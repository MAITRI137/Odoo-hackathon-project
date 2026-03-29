import { db } from "@/lib/db";
import { requireRole } from "@/lib/auth-helpers";
import { NotFoundError, ValidationAppError } from "@/lib/errors";
import { handleApiError, jsonOk } from "@/lib/http";
import { approvalRuleSchema } from "@/lib/validators";

type RouteContext = {
  params: {
    id: string;
  };
};

export async function PATCH(request: Request, context: RouteContext) {
  try {
    const session = await requireRole(["ADMIN"]);
    const body = await request.json();
    const parsed = approvalRuleSchema.parse(body);

    const existingRule = await db.approvalRule.findFirst({
      where: {
        id: context.params.id,
        companyId: session.user.companyId
      }
    });

    if (!existingRule) {
      throw new NotFoundError("Approval rule not found");
    }

    const approverUsers = await db.user.findMany({
      where: {
        companyId: session.user.companyId,
        id: {
          in: parsed.approvers.map((approver) => approver.approverId)
        },
        role: {
          in: ["MANAGER", "ADMIN"]
        }
      }
    });

    if (approverUsers.length !== parsed.approvers.length) {
      throw new ValidationAppError("One or more selected approvers are invalid");
    }

    await db.$transaction(async (tx) => {
      await tx.approvalRule.update({
        where: { id: existingRule.id },
        data: {
          name: parsed.name,
          description: parsed.description ?? null,
          isManagerApprover: parsed.isManagerApprover,
          isSequential: parsed.isSequential,
          minimumApprovalPercentage: parsed.minimumApprovalPercentage ?? null
        }
      });

      await tx.approvalRuleApprover.deleteMany({
        where: {
          ruleId: existingRule.id
        }
      });

      await tx.approvalRuleApprover.createMany({
        data: parsed.approvers.map((approver, index) => ({
          ruleId: existingRule.id,
          approverId: approver.approverId,
          isRequired: approver.isRequired,
          sequence: index + 1
        }))
      });
    });

    return jsonOk({ message: "Approval rule updated successfully" });
  } catch (error) {
    return handleApiError(error);
  }
}

export async function DELETE(_request: Request, context: RouteContext) {
  try {
    const session = await requireRole(["ADMIN"]);

    const existingRule = await db.approvalRule.findFirst({
      where: {
        id: context.params.id,
        companyId: session.user.companyId
      }
    });

    if (!existingRule) {
      throw new NotFoundError("Approval rule not found");
    }

    await db.approvalRule.delete({
      where: {
        id: existingRule.id
      }
    });

    return jsonOk({ message: "Approval rule deleted successfully" });
  } catch (error) {
    return handleApiError(error);
  }
}
