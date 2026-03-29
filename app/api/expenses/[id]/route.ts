import { db } from "@/lib/db";
import { requireRole, requireSession } from "@/lib/auth-helpers";
import {
  ForbiddenError,
  NotFoundError,
  ValidationAppError
} from "@/lib/errors";
import { convertAmountToCompanyCurrency } from "@/lib/currencyService";
import { handleApiError, jsonOk } from "@/lib/http";
import { expenseDraftSchema } from "@/lib/validators";

type RouteContext = {
  params: {
    id: string;
  };
};

export async function GET(_request: Request, context: RouteContext) {
  try {
    const session = await requireSession();

    const expense = await db.expense.findUnique({
      where: { id: context.params.id },
      include: {
        employee: {
          include: {
            manager: {
              select: {
                id: true,
                name: true
              }
            }
          }
        },
        approvalRequests: {
          include: {
            approver: {
              select: {
                id: true,
                name: true,
                email: true,
                role: true
              }
            }
          },
          orderBy: { sequence: "asc" }
        },
        auditLogs: {
          orderBy: { createdAt: "asc" }
        }
      }
    });

    if (!expense) {
      throw new NotFoundError("Expense not found");
    }

    const canView =
      session.user.role === "ADMIN"
        ? expense.employee.companyId === session.user.companyId
        : session.user.role === "MANAGER"
          ? expense.employee.companyId === session.user.companyId &&
            (expense.employee.managerId === session.user.id ||
              expense.approvalRequests.some(
                (requestRecord) => requestRecord.approverId === session.user.id
              ))
          : expense.employeeId === session.user.id;

    if (!canView) {
      throw new ForbiddenError();
    }

    return jsonOk({ expense });
  } catch (error) {
    return handleApiError(error);
  }
}

export async function PATCH(request: Request, context: RouteContext) {
  try {
    const session = await requireRole(["EMPLOYEE"]);
    const body = await request.json();
    const parsed = expenseDraftSchema.parse({
      ...body,
      amount: Number(body.amount)
    });

    const expense = await db.expense.findUnique({
      where: { id: context.params.id },
      include: {
        employee: {
          include: {
            company: true
          }
        }
      }
    });

    if (!expense || expense.employee.companyId !== session.user.companyId) {
      throw new NotFoundError("Expense not found");
    }

    if (expense.employeeId !== session.user.id) {
      throw new ForbiddenError("You can only update your own expenses");
    }

    if (expense.status !== "DRAFT") {
      throw new ValidationAppError("Only draft expenses can be edited");
    }

    const conversion = await convertAmountToCompanyCurrency(
      parsed.amount,
      parsed.currency,
      expense.employee.company.currency
    );

    await db.expense.update({
      where: { id: expense.id },
      data: {
        title: parsed.description,
        description: parsed.description,
        category: parsed.category,
        date: parsed.date,
        amount: parsed.amount,
        currency: parsed.currency.toUpperCase(),
        amountInCompanyCurrency: conversion.convertedAmount,
        exchangeRate: conversion.exchangeRate,
        receiptUrl: parsed.receiptUrl ?? null,
        remarks: parsed.remarks ?? null
      }
    });

    return jsonOk({
      message: "Draft expense updated successfully",
      conversionWarning: conversion.warning
    });
  } catch (error) {
    return handleApiError(error);
  }
}
