import { db } from "@/lib/db";
import { requireRole } from "@/lib/auth-helpers";
import { ValidationAppError } from "@/lib/errors";
import { handleApiError, jsonOk } from "@/lib/http";
import { approvalRuleSchema } from "@/lib/validators";

export async function GET() {
  try {
    const session = await requireRole(["ADMIN"]);

    const rules = await db.approvalRule.findMany({
      where: {
        companyId: session.user.companyId
      },
      include: {
        approvers: {
          orderBy: { sequence: "asc" },
          include: {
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
      },
      orderBy: { createdAt: "desc" }
    });

    return jsonOk({ rules });
  } catch (error) {
    return handleApiError(error);
  }
}

export async function POST(request: Request) {
  try {
    const session = await requireRole(["ADMIN"]);
    const body = await request.json();
    const parsed = approvalRuleSchema.parse(body);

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

    const rule = await db.approvalRule.create({
      data: {
        companyId: session.user.companyId,
        name: parsed.name,
        description: parsed.description ?? null,
        isManagerApprover: parsed.isManagerApprover,
        isSequential: parsed.isSequential,
        minimumApprovalPercentage: parsed.minimumApprovalPercentage ?? null,
        approvers: {
          create: parsed.approvers.map((approver, index) => ({
            approverId: approver.approverId,
            isRequired: approver.isRequired,
            sequence: index + 1
          }))
        }
      }
    });

    return jsonOk({ message: "Approval rule created successfully", ruleId: rule.id }, 201);
  } catch (error) {
    return handleApiError(error);
  }
}
