"use client";

import Link from "next/link";
import { useState } from "react";
import useSWR from "swr";

import type { ExpenseListItem } from "@/types";
import { useAppSession } from "@/components/providers/SessionContextProvider";
import { Card } from "@/components/ui/Card";
import { Table } from "@/components/ui/Table";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { Modal } from "@/components/ui/Modal";
import { useToast } from "@/components/ui/Toast";
import { APP_ROUTES } from "@/lib/constants";
import { formatCurrencyValue, formatDateLabel } from "@/lib/utils";
import { RoleGate } from "@/components/layout/RoleGate";
import { ReceiptAccessButton } from "@/components/expenses/ReceiptAccessButton";

type ExpensesResponse = {
  expenses: ExpenseListItem[];
};

export default function AdminExpensesPage() {
  const { user } = useAppSession();
  const { showToast } = useToast();
  const { data, mutate } = useSWR<ExpensesResponse>("/api/expenses");
  const [overrideExpenseId, setOverrideExpenseId] = useState<string | null>(null);
  const [decision, setDecision] = useState<"APPROVED" | "REJECTED">("APPROVED");
  const [comments, setComments] = useState("");

  if (!user) {
    return null;
  }

  return (
    <RoleGate roles={["ADMIN"]}>
      <div className="space-y-6">
        <section className="page-hero px-6 py-7 md:px-8">
          <div className="golden-grid">
            <div>
              <p className="text-caption font-semibold uppercase tracking-[0.2em] text-brand-accent">
                Company Controls
              </p>
              <h1 className="mt-3 text-[28px] font-bold leading-[1.2] text-brand-text">
                Review company-wide spend, inspect outcomes, and intervene only when exceptions need admin judgment.
              </h1>
            </div>
            <div className="rounded-[18px] border border-white/60 bg-white/60 p-5 shadow-glass backdrop-blur-xl">
              <p className="text-caption uppercase tracking-[0.16em] text-brand-muted">Visible Expenses</p>
              <p className="mt-2 text-heading-lg text-brand-text">{data?.expenses.length ?? 0}</p>
              <p className="mt-1 text-body text-brand-muted">Overrides available for active submissions</p>
            </div>
          </div>
        </section>

        <Card
          title="All Expenses"
          subtitle="Review company-wide submissions and override pending workflows when needed."
        >
          <Table
            data={data?.expenses ?? []}
            rowKey={(expense) => expense.id}
            emptyState="No company expenses have been recorded yet."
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
            render: (expense) => formatDateLabel(expense.date)
          },
          {
            key: "status",
            header: "Status",
            sortable: true,
            render: (expense) => (
              <Badge
                tone={
                  expense.status === "APPROVED"
                    ? "green"
                    : expense.status === "REJECTED"
                      ? "red"
                      : expense.status === "SUBMITTED"
                        ? "blue"
                        : "gray"
                }
              >
                {expense.status}
              </Badge>
            )
          },
          {
            key: "amount",
            header: "Amount",
            sortable: true,
            render: (expense) =>
              formatCurrencyValue(expense.amountInCompanyCurrency, user.companyCurrency),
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
            key: "actions",
            header: "Actions",
            render: (expense) => (
              <div
                className="flex flex-wrap gap-2"
                onClick={(event) => event.stopPropagation()}
              >
                <Link
                  href={`${APP_ROUTES.expenses}/${expense.id}`}
                  className="inline-flex h-10 items-center rounded-control border border-brand-primary px-3 text-body font-medium text-brand-primary transition hover:bg-brand-rowHover"
                >
                  View
                </Link>
                {expense.status === "SUBMITTED" ? (
                  <>
                    <Button
                      type="button"
                      variant="success"
                      onClick={() => {
                        setDecision("APPROVED");
                        setOverrideExpenseId(expense.id);
                      }}
                    >
                      Override Approve
                    </Button>
                    <Button
                      type="button"
                      variant="danger"
                      onClick={() => {
                        setDecision("REJECTED");
                        setOverrideExpenseId(expense.id);
                      }}
                    >
                      Override Reject
                    </Button>
                  </>
                ) : null}
              </div>
            )
          }
            ]}
          />

          <Modal
            open={Boolean(overrideExpenseId)}
            onClose={() => setOverrideExpenseId(null)}
            title={decision === "APPROVED" ? "Override Approval" : "Override Rejection"}
            description="This decision bypasses the remaining workflow and writes an audit log entry."
          >
            <div className="space-y-4">
              <textarea
                rows={5}
                value={comments}
                onChange={(event) => setComments(event.target.value)}
                className="w-full rounded-control border border-brand-line px-3 py-3 text-body outline-none focus:ring-2 focus:ring-brand-primary/25"
                placeholder="Explain why you are overriding this expense"
              />
              <div className="flex justify-end gap-3">
                <Button type="button" variant="secondary" onClick={() => setOverrideExpenseId(null)}>
                  Cancel
                </Button>
                <Button
                  type="button"
                  variant={decision === "APPROVED" ? "success" : "danger"}
                  onClick={async () => {
                    if (!overrideExpenseId) {
                      return;
                    }

                    const response = await fetch(`/api/admin/expenses/${overrideExpenseId}/override`, {
                      method: "POST",
                      headers: {
                        "Content-Type": "application/json"
                      },
                      body: JSON.stringify({
                        decision,
                        comments
                      })
                    });
                    const result = (await response.json()) as { message: string };

                    if (!response.ok) {
                      showToast({
                        title: "Override failed",
                        description: result.message,
                        tone: "error"
                      });
                      return;
                    }

                    showToast({
                      title: "Override applied",
                      description: "The expense has been forced to a final state.",
                      tone: "success"
                    });
                    setOverrideExpenseId(null);
                    setComments("");
                    await mutate();
                  }}
                >
                  Confirm Override
                </Button>
              </div>
            </div>
          </Modal>
        </Card>
      </div>
    </RoleGate>
  );
}
