"use client";

import { ExpenseDetailView } from "@/components/expenses/ExpenseDetailView";

export default function SharedExpenseDetailPage({
  params
}: {
  params: { id: string };
}) {
  return <ExpenseDetailView expenseId={params.id} />;
}
