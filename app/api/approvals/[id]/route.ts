import { requireRole } from "@/lib/auth-helpers";
import { processApprovalDecision } from "@/lib/approvalEngine";
import { handleApiError, jsonOk } from "@/lib/http";
import { approvalDecisionSchema } from "@/lib/validators";

type RouteContext = {
  params: {
    id: string;
  };
};

export async function PATCH(request: Request, context: RouteContext) {
  try {
    const session = await requireRole(["MANAGER", "ADMIN"]);
    const body = await request.json();
    const parsed = approvalDecisionSchema.parse(body);

    await processApprovalDecision({
      approvalRequestId: context.params.id,
      actorId: session.user.id,
      companyId: session.user.companyId,
      decision: parsed.decision,
      comments: parsed.comments ?? null
    });

    return jsonOk({ message: "Approval updated successfully" });
  } catch (error) {
    return handleApiError(error);
  }
}
