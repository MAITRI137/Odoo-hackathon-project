import { db } from "@/lib/db";
import { requireRole } from "@/lib/auth-helpers";
import { handleApiError, jsonOk } from "@/lib/http";
import { submitExpenseAndStartWorkflow } from "@/lib/approvalEngine";

type RouteContext = {
  params: {
    id: string;
  };
};

export async function POST(_request: Request, context: RouteContext) {
  try {
    const session = await requireRole(["EMPLOYEE"]);

    const expense = await db.expense.findUnique({
      where: { id: context.params.id },
      include: {
        employee: true
      }
    });

    if (!expense || expense.employee.companyId !== session.user.companyId) {
      return jsonOk({ message: "Expense not found" }, 404);
    }

    await submitExpenseAndStartWorkflow({
      expenseId: expense.id,
      actorId: session.user.id,
      companyId: session.user.companyId
    });

    return jsonOk({ message: "Expense submitted successfully" });
  } catch (error) {
    return handleApiError(error);
  }
}
