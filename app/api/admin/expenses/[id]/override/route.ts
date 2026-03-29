import { requireRole } from "@/lib/auth-helpers";
import { overrideExpenseByAdmin } from "@/lib/approvalEngine";
import { handleApiError, jsonOk } from "@/lib/http";
import { adminOverrideSchema } from "@/lib/validators";

type RouteContext = {
  params: {
    id: string;
  };
};

export async function POST(request: Request, context: RouteContext) {
  try {
    const session = await requireRole(["ADMIN"]);
    const body = await request.json();
    const parsed = adminOverrideSchema.parse(body);

    await overrideExpenseByAdmin({
      expenseId: context.params.id,
      actorId: session.user.id,
      actorName: session.user.name ?? "Admin",
      companyId: session.user.companyId,
      decision: parsed.decision,
      comments: parsed.comments
    });

    return jsonOk({ message: "Expense was overridden successfully" });
  } catch (error) {
    return handleApiError(error);
  }
}
