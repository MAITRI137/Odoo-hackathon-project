import "server-only";

import {
  ApprovalRequestStatus,
  ExpenseStatus,
  NotificationType,
  Prisma,
  UserRole
} from "@prisma/client";

import { db } from "@/lib/db";
import { APP_ROUTES, AUDIT_ACTIONS } from "@/lib/constants";
import {
  ForbiddenError,
  NotFoundError,
  ValidationAppError
} from "@/lib/errors";
import {
  convertAmountToCompanyCurrency
} from "@/lib/currencyService";
import {
  sendApprovalRequestEmail,
  sendExpenseOutcomeEmail
} from "@/lib/emailService";
import { createNotifications } from "@/lib/notificationService";

type TransactionClient = Prisma.TransactionClient;

type WorkflowNotification =
  | {
      type: "approval-request";
      approverEmail: string;
      approverName: string;
      employeeName: string;
      expenseTitle: string;
      amount: number;
      currency: string;
      companyCurrencyAmount: number;
      companyCurrency: string;
    }
  | {
      type: "expense-outcome";
      employeeEmail: string;
      employeeName: string;
      decision: "APPROVED" | "REJECTED";
      expenseTitle: string;
      comments?: string | null;
    };

type WorkflowPlanItem = {
  approverId: string;
  approverName: string;
  approverEmail: string;
  approverRole: UserRole;
  sequence: number;
  isRequired: boolean;
};

type WorkflowContext = {
  expense: {
    id: string;
    title: string;
    amount: number;
    currency: string;
    status: ExpenseStatus;
    employee: {
      id: string;
      name: string;
      email: string;
      companyId: string;
      managerId: string | null;
      company: {
        id: string;
        currency: string;
      };
      manager: {
        id: string;
        name: string;
        email: string;
        role: UserRole;
      } | null;
    };
  };
  rule: {
    id: string;
    isManagerApprover: boolean;
    isSequential: boolean;
    minimumApprovalPercentage: number | null;
    approvers: Array<{
      approverId: string;
      sequence: number;
      isRequired: boolean;
      approver: {
        id: string;
        name: string;
        email: string;
        role: UserRole;
      };
    }>;
  };
};

type InAppNotification = {
  userId: string;
  title: string;
  message: string;
  link?: string | null;
  type?: NotificationType;
};

async function getWorkflowContext(tx: TransactionClient, expenseId: string): Promise<WorkflowContext> {
  const expense = await tx.expense.findUnique({
    where: { id: expenseId },
    select: {
      id: true,
      title: true,
      amount: true,
      currency: true,
      status: true,
      employee: {
        select: {
          id: true,
          name: true,
          email: true,
          companyId: true,
          managerId: true,
          company: {
            select: {
              id: true,
              currency: true
            }
          },
          manager: {
            select: {
              id: true,
              name: true,
              email: true,
              role: true
            }
          }
        }
      }
    }
  });

  if (!expense) {
    throw new NotFoundError("Expense not found");
  }

  const rule = await tx.approvalRule.findFirst({
    where: { companyId: expense.employee.companyId },
    orderBy: { createdAt: "desc" },
    select: {
      id: true,
      isManagerApprover: true,
      isSequential: true,
      minimumApprovalPercentage: true,
      approvers: {
        orderBy: { sequence: "asc" },
        select: {
          approverId: true,
          sequence: true,
          isRequired: true,
          approver: {
            select: {
              id: true,
              name: true,
              email: true,
              role: true
            }
          }
        }
      }
    }
  });

  if (!rule) {
    throw new ValidationAppError("Create an approval rule before submitting expenses");
  }

  return { expense, rule };
}

function buildApprovalPlan(context: WorkflowContext) {
  const plan = new Map<string, WorkflowPlanItem>();

  if (context.rule.isManagerApprover) {
    if (!context.expense.employee.manager) {
      throw new ValidationAppError(
        "This employee does not have a direct manager assigned. Ask an admin to assign one before submitting."
      );
    }

    plan.set(context.expense.employee.manager.id, {
      approverId: context.expense.employee.manager.id,
      approverName: context.expense.employee.manager.name,
      approverEmail: context.expense.employee.manager.email,
      approverRole: context.expense.employee.manager.role,
      sequence: 0,
      isRequired: false
    });
  }

  for (const approver of context.rule.approvers) {
    const existing = plan.get(approver.approverId);
    if (existing) {
      plan.set(approver.approverId, {
        ...existing,
        isRequired: existing.isRequired || approver.isRequired
      });
      continue;
    }

    plan.set(approver.approverId, {
      approverId: approver.approverId,
      approverName: approver.approver.name,
      approverEmail: approver.approver.email,
      approverRole: approver.approver.role,
      sequence: approver.sequence,
      isRequired: approver.isRequired
    });
  }

  return Array.from(plan.values()).sort((a, b) => a.sequence - b.sequence);
}

async function createAuditLog(
  tx: TransactionClient,
  expenseId: string,
  actorId: string,
  actorName: string,
  action: string,
  comments?: string | null
) {
  await tx.auditLog.create({
    data: {
      expenseId,
      actorId,
      actorName,
      action,
      comments: comments ?? null
    }
  });
}

async function createApprovalRequests(
  tx: TransactionClient,
  expenseId: string,
  planItems: WorkflowPlanItem[]
) {
  if (planItems.length === 0) {
    return;
  }

  await tx.approvalRequest.createMany({
    data: planItems.map((item) => ({
      expenseId,
      approverId: item.approverId,
      sequence: item.sequence,
      status: ApprovalRequestStatus.PENDING
    }))
  });
}

function buildExpenseLink(expenseId: string) {
  return `${APP_ROUTES.expenses}/${expenseId}`;
}

function buildApprovalsLink() {
  return APP_ROUTES.managerApprovals;
}

function buildAssignmentNotifications(params: {
  expenseId: string;
  expenseTitle: string;
  employeeName: string;
  planItems: WorkflowPlanItem[];
}) {
  return params.planItems.map<InAppNotification>((item) => ({
    userId: item.approverId,
    title: "New approval request",
    message: `${params.employeeName} submitted "${params.expenseTitle}" and it is now waiting for your decision.`,
    link: buildApprovalsLink(),
    type: NotificationType.APPROVAL_ASSIGNED
  }));
}

function buildProgressNotification(params: {
  userId: string;
  expenseId: string;
  expenseTitle: string;
  approverName: string;
  decision: "APPROVED" | "REJECTED";
  comments?: string | null;
  nextApproverName?: string;
}) {
  const decisionLabel = params.decision === "APPROVED" ? "approved" : "rejected";
  const nextStep = params.nextApproverName
    ? ` Next approver: ${params.nextApproverName}.`
    : " The workflow is still being evaluated.";
  const commentText = params.comments ? ` Comment: ${params.comments}` : "";

  return {
    userId: params.userId,
    title: `Expense ${decisionLabel} at this step`,
    message: `${params.approverName} ${decisionLabel} "${params.expenseTitle}".${nextStep}${commentText}`,
    link: buildExpenseLink(params.expenseId),
    type: NotificationType.APPROVAL_ACTIVITY
  } satisfies InAppNotification;
}

function buildOutcomeNotification(params: {
  userId: string;
  expenseId: string;
  expenseTitle: string;
  actorName: string;
  decision: "APPROVED" | "REJECTED";
  comments?: string | null;
}) {
  const commentText = params.comments ? ` Comment: ${params.comments}` : "";
  const decisionLabel = params.decision === "APPROVED" ? "approved" : "rejected";

  return {
    userId: params.userId,
    title: params.decision === "APPROVED" ? "Expense approved" : "Expense rejected",
    message: `${params.actorName} marked "${params.expenseTitle}" as ${decisionLabel}.${commentText}`,
    link: buildExpenseLink(params.expenseId),
    type:
      params.decision === "APPROVED"
        ? NotificationType.EXPENSE_APPROVED
        : NotificationType.EXPENSE_REJECTED
  } satisfies InAppNotification;
}

function getNextPlanItemsToCreate(
  plan: WorkflowPlanItem[],
  existingRequests: Array<{ approverId: string; sequence: number }>,
  isSequential: boolean
) {
  const existingKeys = new Set(existingRequests.map((request) => `${request.approverId}:${request.sequence}`));
  const remaining = plan.filter((item) => !existingKeys.has(`${item.approverId}:${item.sequence}`));

  if (remaining.length === 0) {
    return [];
  }

  return isSequential ? [remaining[0]] : remaining;
}

function evaluateWorkflow(params: {
  plan: WorkflowPlanItem[];
  requests: Array<{
    approverId: string;
    sequence: number;
    status: ApprovalRequestStatus;
  }>;
  minimumApprovalPercentage: number | null;
}) {
  const totalApprovers = params.plan.length;
  const approvedCount = params.requests.filter((request) => request.status === ApprovalRequestStatus.APPROVED).length;
  const rejectedCount = params.requests.filter((request) => request.status === ApprovalRequestStatus.REJECTED).length;
  const pendingCount = totalApprovers - approvedCount - rejectedCount;

  const requiredApproved = params.requests.some((request) => {
    const planItem = params.plan.find(
      (item) => item.approverId === request.approverId && item.sequence === request.sequence
    );
    return Boolean(planItem?.isRequired && request.status === ApprovalRequestStatus.APPROVED);
  });

  const requiredRejected = params.requests.some((request) => {
    const planItem = params.plan.find(
      (item) => item.approverId === request.approverId && item.sequence === request.sequence
    );
    return Boolean(planItem?.isRequired && request.status === ApprovalRequestStatus.REJECTED);
  });

  const percentageMet =
    params.minimumApprovalPercentage !== null &&
    totalApprovers > 0 &&
    (approvedCount / totalApprovers) * 100 >= params.minimumApprovalPercentage;

  const maxPossiblePercentage =
    totalApprovers > 0 ? ((approvedCount + pendingCount) / totalApprovers) * 100 : 0;

  return {
    totalApprovers,
    approvedCount,
    rejectedCount,
    pendingCount,
    requiredApproved,
    requiredRejected,
    percentageMet,
    maxPossiblePercentage
  };
}

async function finalizeExpense(
  tx: TransactionClient,
  params: {
    expenseId: string;
    actorId: string;
    actorName: string;
    decision: "APPROVED" | "REJECTED";
    comments?: string | null;
  }
) {
  const finalStatus =
    params.decision === "APPROVED" ? ExpenseStatus.APPROVED : ExpenseStatus.REJECTED;

  await tx.expense.update({
    where: { id: params.expenseId },
    data: {
      status: finalStatus
    }
  });

  await tx.approvalRequest.updateMany({
    where: {
      expenseId: params.expenseId,
      status: ApprovalRequestStatus.PENDING
    },
    data: {
      status:
        params.decision === "APPROVED"
          ? ApprovalRequestStatus.APPROVED
          : ApprovalRequestStatus.REJECTED,
      comments:
        params.decision === "APPROVED"
          ? "Automatically closed after final approval."
          : "Automatically closed after final rejection.",
      actionedAt: new Date()
    }
  });

  await createAuditLog(
    tx,
    params.expenseId,
    params.actorId,
    params.actorName,
    params.decision === "APPROVED"
      ? AUDIT_ACTIONS.finalApproved
      : AUDIT_ACTIONS.finalRejected,
    params.comments
  );
}

async function deliverNotifications(notifications: WorkflowNotification[]) {
  await Promise.all(
    notifications.map(async (notification) => {
      if (notification.type === "approval-request") {
        await sendApprovalRequestEmail(notification);
        return;
      }

      await sendExpenseOutcomeEmail(notification);
    })
  );
}

export async function submitExpenseAndStartWorkflow(params: {
  expenseId: string;
  actorId: string;
  companyId: string;
}) {
  const notifications = await db.$transaction(async (tx) => {
    const expense = await tx.expense.findUnique({
      where: { id: params.expenseId },
      include: {
        employee: {
          include: {
            company: true
          }
        }
      }
    });

    if (!expense || expense.employee.companyId !== params.companyId) {
      throw new NotFoundError("Expense not found");
    }

    if (expense.employeeId !== params.actorId) {
      throw new ForbiddenError("You can only submit your own expenses");
    }

    if (expense.status !== ExpenseStatus.DRAFT) {
      throw new ValidationAppError("Only draft expenses can be submitted");
    }

    const conversion = await convertAmountToCompanyCurrency(
      expense.amount,
      expense.currency,
      expense.employee.company.currency
    );

    await tx.expense.update({
      where: { id: expense.id },
      data: {
        status: ExpenseStatus.SUBMITTED,
        amountInCompanyCurrency: conversion.convertedAmount,
        exchangeRate: conversion.exchangeRate
      }
    });

    await createAuditLog(
      tx,
      expense.id,
      expense.employee.id,
      expense.employee.name,
      AUDIT_ACTIONS.submitted,
      conversion.warning
    );

    const context = await getWorkflowContext(tx, expense.id);
    const plan = buildApprovalPlan(context);
    const initialPlanItems = context.rule.isManagerApprover
      ? plan.filter((item) => item.sequence === 0)
      : getNextPlanItemsToCreate(plan, [], context.rule.isSequential);

    await createApprovalRequests(tx, expense.id, initialPlanItems);
    await createNotifications(
      tx,
      buildAssignmentNotifications({
        expenseId: expense.id,
        expenseTitle: context.expense.title,
        employeeName: context.expense.employee.name,
        planItems: initialPlanItems
      })
    );

    return initialPlanItems.map<WorkflowNotification>((item) => ({
      type: "approval-request",
      approverEmail: item.approverEmail,
      approverName: item.approverName,
      employeeName: context.expense.employee.name,
      expenseTitle: context.expense.title,
      amount: context.expense.amount,
      currency: context.expense.currency,
      companyCurrencyAmount: conversion.convertedAmount,
      companyCurrency: context.expense.employee.company.currency
    }));
  });

  await deliverNotifications(notifications);
}

export async function processApprovalDecision(params: {
  approvalRequestId: string;
  actorId: string;
  companyId: string;
  decision: "APPROVED" | "REJECTED";
  comments?: string | null;
}) {
  const notifications = await db.$transaction(async (tx) => {
    const approvalRequest = await tx.approvalRequest.findUnique({
      where: { id: params.approvalRequestId },
      include: {
        approver: true,
        expense: {
          include: {
            employee: {
              include: {
                company: true
              }
            }
          }
        }
      }
    });

    if (!approvalRequest || approvalRequest.expense.employee.companyId !== params.companyId) {
      throw new NotFoundError("Approval request not found");
    }

    if (approvalRequest.approverId !== params.actorId) {
      throw new ForbiddenError("You can only action approvals assigned to you");
    }

    if (approvalRequest.status !== ApprovalRequestStatus.PENDING) {
      throw new ValidationAppError("This approval request has already been actioned");
    }

    if (approvalRequest.expense.status !== ExpenseStatus.SUBMITTED) {
      throw new ValidationAppError("This expense is already in a final state");
    }

    await tx.approvalRequest.update({
      where: { id: approvalRequest.id },
      data: {
        status:
          params.decision === "APPROVED"
            ? ApprovalRequestStatus.APPROVED
            : ApprovalRequestStatus.REJECTED,
        comments: params.comments ?? null,
        actionedAt: new Date()
      }
    });

    await createAuditLog(
      tx,
      approvalRequest.expenseId,
      approvalRequest.approverId,
      approvalRequest.approver.name,
      params.decision === "APPROVED" ? AUDIT_ACTIONS.approved : AUDIT_ACTIONS.rejected,
      params.comments
    );

    const context = await getWorkflowContext(tx, approvalRequest.expenseId);
    const plan = buildApprovalPlan(context);

    const requests = await tx.approvalRequest.findMany({
      where: { expenseId: approvalRequest.expenseId },
      select: {
        approverId: true,
        sequence: true,
        status: true
      },
      orderBy: { sequence: "asc" }
    });

    const evaluation = evaluateWorkflow({
      plan,
      requests,
      minimumApprovalPercentage: context.rule.minimumApprovalPercentage
    });

    if (evaluation.requiredRejected) {
      await finalizeExpense(tx, {
        expenseId: approvalRequest.expenseId,
        actorId: approvalRequest.approverId,
        actorName: approvalRequest.approver.name,
        decision: "REJECTED",
        comments: params.comments
      });
      await createNotifications(tx, [
        buildOutcomeNotification({
          userId: approvalRequest.expense.employee.id,
          expenseId: approvalRequest.expenseId,
          expenseTitle: approvalRequest.expense.title,
          actorName: approvalRequest.approver.name,
          decision: "REJECTED",
          comments: params.comments
        })
      ]);

      return [
        {
          type: "expense-outcome",
          employeeEmail: approvalRequest.expense.employee.email,
          employeeName: approvalRequest.expense.employee.name,
          decision: "REJECTED",
          expenseTitle: approvalRequest.expense.title,
          comments: params.comments
        } satisfies WorkflowNotification
      ];
    }

    if (evaluation.requiredApproved || evaluation.percentageMet) {
      await finalizeExpense(tx, {
        expenseId: approvalRequest.expenseId,
        actorId: approvalRequest.approverId,
        actorName: approvalRequest.approver.name,
        decision: "APPROVED",
        comments: params.comments
      });
      await createNotifications(tx, [
        buildOutcomeNotification({
          userId: approvalRequest.expense.employee.id,
          expenseId: approvalRequest.expenseId,
          expenseTitle: approvalRequest.expense.title,
          actorName: approvalRequest.approver.name,
          decision: "APPROVED",
          comments: params.comments
        })
      ]);

      return [
        {
          type: "expense-outcome",
          employeeEmail: approvalRequest.expense.employee.email,
          employeeName: approvalRequest.expense.employee.name,
          decision: "APPROVED",
          expenseTitle: approvalRequest.expense.title,
          comments: params.comments
        } satisfies WorkflowNotification
      ];
    }

    const noPercentageRule = context.rule.minimumApprovalPercentage === null;

    if (noPercentageRule && params.decision === "REJECTED") {
      await finalizeExpense(tx, {
        expenseId: approvalRequest.expenseId,
        actorId: approvalRequest.approverId,
        actorName: approvalRequest.approver.name,
        decision: "REJECTED",
        comments: params.comments
      });
      await createNotifications(tx, [
        buildOutcomeNotification({
          userId: approvalRequest.expense.employee.id,
          expenseId: approvalRequest.expenseId,
          expenseTitle: approvalRequest.expense.title,
          actorName: approvalRequest.approver.name,
          decision: "REJECTED",
          comments: params.comments
        })
      ]);

      return [
        {
          type: "expense-outcome",
          employeeEmail: approvalRequest.expense.employee.email,
          employeeName: approvalRequest.expense.employee.name,
          decision: "REJECTED",
          expenseTitle: approvalRequest.expense.title,
          comments: params.comments
        } satisfies WorkflowNotification
      ];
    }

    if (
      context.rule.minimumApprovalPercentage !== null &&
      evaluation.maxPossiblePercentage < context.rule.minimumApprovalPercentage
    ) {
      await finalizeExpense(tx, {
        expenseId: approvalRequest.expenseId,
        actorId: approvalRequest.approverId,
        actorName: approvalRequest.approver.name,
        decision: "REJECTED",
        comments: params.comments
      });
      await createNotifications(tx, [
        buildOutcomeNotification({
          userId: approvalRequest.expense.employee.id,
          expenseId: approvalRequest.expenseId,
          expenseTitle: approvalRequest.expense.title,
          actorName: approvalRequest.approver.name,
          decision: "REJECTED",
          comments: params.comments
        })
      ]);

      return [
        {
          type: "expense-outcome",
          employeeEmail: approvalRequest.expense.employee.email,
          employeeName: approvalRequest.expense.employee.name,
          decision: "REJECTED",
          expenseTitle: approvalRequest.expense.title,
          comments: params.comments
        } satisfies WorkflowNotification
      ];
    }

    if (noPercentageRule && evaluation.approvedCount === evaluation.totalApprovers) {
      await finalizeExpense(tx, {
        expenseId: approvalRequest.expenseId,
        actorId: approvalRequest.approverId,
        actorName: approvalRequest.approver.name,
        decision: "APPROVED",
        comments: params.comments
      });
      await createNotifications(tx, [
        buildOutcomeNotification({
          userId: approvalRequest.expense.employee.id,
          expenseId: approvalRequest.expenseId,
          expenseTitle: approvalRequest.expense.title,
          actorName: approvalRequest.approver.name,
          decision: "APPROVED",
          comments: params.comments
        })
      ]);

      return [
        {
          type: "expense-outcome",
          employeeEmail: approvalRequest.expense.employee.email,
          employeeName: approvalRequest.expense.employee.name,
          decision: "APPROVED",
          expenseTitle: approvalRequest.expense.title,
          comments: params.comments
        } satisfies WorkflowNotification
      ];
    }

    if (evaluation.pendingCount === 0 && context.rule.minimumApprovalPercentage !== null) {
      await finalizeExpense(tx, {
        expenseId: approvalRequest.expenseId,
        actorId: approvalRequest.approverId,
        actorName: approvalRequest.approver.name,
        decision: "REJECTED",
        comments: params.comments
      });
      await createNotifications(tx, [
        buildOutcomeNotification({
          userId: approvalRequest.expense.employee.id,
          expenseId: approvalRequest.expenseId,
          expenseTitle: approvalRequest.expense.title,
          actorName: approvalRequest.approver.name,
          decision: "REJECTED",
          comments: params.comments
        })
      ]);

      return [
        {
          type: "expense-outcome",
          employeeEmail: approvalRequest.expense.employee.email,
          employeeName: approvalRequest.expense.employee.name,
          decision: "REJECTED",
          expenseTitle: approvalRequest.expense.title,
          comments: params.comments
        } satisfies WorkflowNotification
      ];
    }

    const nextPlanItems = getNextPlanItemsToCreate(plan, requests, context.rule.isSequential);
    await createApprovalRequests(tx, approvalRequest.expenseId, nextPlanItems);
    await createNotifications(tx, [
      buildProgressNotification({
        userId: approvalRequest.expense.employee.id,
        expenseId: approvalRequest.expenseId,
        expenseTitle: approvalRequest.expense.title,
        approverName: approvalRequest.approver.name,
        decision: params.decision,
        comments: params.comments,
        nextApproverName: nextPlanItems[0]?.approverName
      }),
      ...buildAssignmentNotifications({
        expenseId: approvalRequest.expenseId,
        expenseTitle: approvalRequest.expense.title,
        employeeName: approvalRequest.expense.employee.name,
        planItems: nextPlanItems
      })
    ]);

    return nextPlanItems.map<WorkflowNotification>((item) => ({
      type: "approval-request",
      approverEmail: item.approverEmail,
      approverName: item.approverName,
      employeeName: approvalRequest.expense.employee.name,
      expenseTitle: approvalRequest.expense.title,
      amount: approvalRequest.expense.amount,
      currency: approvalRequest.expense.currency,
      companyCurrencyAmount: approvalRequest.expense.amountInCompanyCurrency,
      companyCurrency: approvalRequest.expense.employee.company.currency
    }));
  });

  await deliverNotifications(notifications);
}

export async function overrideExpenseByAdmin(params: {
  expenseId: string;
  actorId: string;
  actorName: string;
  companyId: string;
  decision: "APPROVED" | "REJECTED";
  comments: string;
}) {
  const notifications = await db.$transaction(async (tx) => {
    const expense = await tx.expense.findUnique({
      where: { id: params.expenseId },
      include: {
        employee: {
          include: {
            company: true
          }
        }
      }
    });

    if (!expense || expense.employee.companyId !== params.companyId) {
      throw new NotFoundError("Expense not found");
    }

    await tx.expense.update({
      where: { id: expense.id },
      data: {
        status:
          params.decision === "APPROVED"
            ? ExpenseStatus.APPROVED
            : ExpenseStatus.REJECTED
      }
    });

    await tx.approvalRequest.updateMany({
      where: {
        expenseId: expense.id,
        status: ApprovalRequestStatus.PENDING
      },
      data: {
        status:
          params.decision === "APPROVED"
            ? ApprovalRequestStatus.APPROVED
            : ApprovalRequestStatus.REJECTED,
        comments: `Closed by admin override: ${params.comments}`,
        actionedAt: new Date()
      }
    });

    await createAuditLog(
      tx,
      expense.id,
      params.actorId,
      params.actorName,
      AUDIT_ACTIONS.adminOverride,
      `${params.decision}: ${params.comments}`
    );
    await createNotifications(tx, [
      buildOutcomeNotification({
        userId: expense.employee.id,
        expenseId: expense.id,
        expenseTitle: expense.title,
        actorName: params.actorName,
        decision: params.decision,
        comments: params.comments
      })
    ]);

    return [
      {
        type: "expense-outcome",
        employeeEmail: expense.employee.email,
        employeeName: expense.employee.name,
        decision: params.decision,
        expenseTitle: expense.title,
        comments: params.comments
      } satisfies WorkflowNotification
    ];
  });

  await deliverNotifications(notifications);
}
