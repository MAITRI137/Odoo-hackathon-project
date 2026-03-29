import { db } from "@/lib/db";
import { requireSession } from "@/lib/auth-helpers";
import { handleApiError, jsonOk } from "@/lib/http";

function sumTotal<T extends { amountInCompanyCurrency: number }>(items: T[]) {
  return Number(
    items.reduce((total, item) => total + item.amountInCompanyCurrency, 0).toFixed(2)
  );
}

export async function GET() {
  try {
    const session = await requireSession();

    const where =
      session.user.role === "ADMIN"
        ? {
            employee: {
              companyId: session.user.companyId
            }
          }
        : session.user.role === "MANAGER"
          ? {
              employee: {
                companyId: session.user.companyId,
                managerId: session.user.id
              }
            }
          : {
              employeeId: session.user.id
            };

    const expenses = await db.expense.findMany({
      where,
      select: {
        status: true,
        amountInCompanyCurrency: true,
        date: true,
        updatedAt: true
      }
    });

    const now = new Date();
    const currentMonth = now.getMonth();
    const currentYear = now.getFullYear();

    const drafts = expenses.filter((expense) => expense.status === "DRAFT");
    const submitted = expenses.filter((expense) => expense.status === "SUBMITTED");
    const approved = expenses.filter((expense) => expense.status === "APPROVED");
    const rejected = expenses.filter((expense) => expense.status === "REJECTED");
    const approvedThisMonth = approved.filter(
      (expense) =>
        expense.updatedAt.getMonth() === currentMonth &&
        expense.updatedAt.getFullYear() === currentYear
    );

    return jsonOk({
      summary: {
        draft: { count: drafts.length, total: sumTotal(drafts) },
        submitted: { count: submitted.length, total: sumTotal(submitted) },
        approved: { count: approved.length, total: sumTotal(approved) },
        rejected: { count: rejected.length, total: sumTotal(rejected) },
        toSubmit: { count: drafts.length, total: sumTotal(drafts) },
        waitingApproval: { count: submitted.length, total: sumTotal(submitted) },
        approvedThisMonth: {
          count: approvedThisMonth.length,
          total: sumTotal(approvedThisMonth)
        }
      }
    });
  } catch (error) {
    return handleApiError(error);
  }
}
