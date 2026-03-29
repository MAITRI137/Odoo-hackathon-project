"use client";

import { useRouter } from "next/navigation";

import type { ExpenseListItem } from "@/types";
import { formatCurrencyValue, formatDateLabel } from "@/lib/utils";
import { Badge } from "@/components/ui/Badge";
import { Table } from "@/components/ui/Table";
import { ReceiptAccessButton } from "@/components/expenses/ReceiptAccessButton";

type ExpenseTableProps = {
  expenses: ExpenseListItem[];
  companyCurrency: string;
  basePath?: string;
};

function statusTone(status: ExpenseListItem["status"]) {
  switch (status) {
    case "SUBMITTED":
      return "blue";
    case "APPROVED":
      return "green";
    case "REJECTED":
      return "red";
    default:
      return "gray";
  }
}

export function ExpenseTable({
  expenses,
  companyCurrency,
  basePath = "/employee/expenses"
}: ExpenseTableProps) {
  const router = useRouter();

  return (
    <Table
      data={expenses}
      rowKey={(expense) => expense.id}
      onRowClick={(expense) => router.push(`${basePath}/${expense.id}`)}
      emptyState="No expenses match this view yet."
      columns={[
        {
          key: "description",
          header: "Description",
          sortable: true,
          render: (expense) => (
            <div>
              <p className="font-medium">{expense.description}</p>
              <p className="text-caption text-brand-muted">{expense.employee.name}</p>
            </div>
          )
        },
        {
          key: "date",
          header: "Date",
          sortable: true,
          render: (expense) => formatDateLabel(expense.date),
          sortAccessor: (expense) => new Date(expense.date).getTime()
        },
        {
          key: "category",
          header: "Category",
          sortable: true
        },
        {
          key: "currency",
          header: "Original Amount",
          render: (expense) => formatCurrencyValue(expense.amount, expense.currency)
        },
        {
          key: "amountInCompanyCurrency",
          header: "Amount",
          sortable: true,
          render: (expense) =>
            formatCurrencyValue(expense.amountInCompanyCurrency, companyCurrency),
          sortAccessor: (expense) => expense.amountInCompanyCurrency
        },
        {
          key: "receipt",
          header: "Receipt",
          render: (expense) => (
            <ReceiptAccessButton
              expenseId={expense.id}
              receiptUrl={expense.receiptUrl}
            />
          )
        },
        {
          key: "status",
          header: "Status",
          sortable: true,
          render: (expense) => (
            <Badge tone={statusTone(expense.status)}>{expense.status}</Badge>
          )
        },
        {
          key: "remarks",
          header: "Remarks",
          render: (expense) => expense.remarks ?? "-"
        }
      ]}
    />
  );
}
