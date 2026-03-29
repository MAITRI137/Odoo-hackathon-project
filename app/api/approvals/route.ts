import { db } from "@/lib/db";
import { requireRole } from "@/lib/auth-helpers";
import { handleApiError, jsonOk } from "@/lib/http";

export async function GET() {
  try {
    const session = await requireRole(["MANAGER", "ADMIN"]);

    const approvals = await db.approvalRequest.findMany({
      where: {
        approverId: session.user.id,
        expense: {
          employee: {
            companyId: session.user.companyId
          }
        }
      },
      include: {
        approver: {
          select: {
            id: true,
            name: true,
            email: true,
            role: true
          }
        },
        expense: {
          include: {
            employee: {
              select: {
                id: true,
                name: true,
                email: true
              }
            }
          }
        }
      },
      orderBy: [{ status: "asc" }, { createdAt: "desc" }]
    });

    return jsonOk({ approvals });
  } catch (error) {
    return handleApiError(error);
  }
}
