"use client";

import Link from "next/link";
import { useState } from "react";
import useSWR from "swr";

import type { ApprovalRequestItem } from "@/types";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { Table } from "@/components/ui/Table";
import { APP_ROUTES } from "@/lib/constants";
import { formatCurrencyValue } from "@/lib/utils";
import { useToast } from "@/components/ui/Toast";
import { ApprovalActionModal } from "@/components/approvals/ApprovalActionModal";
import { ReceiptAccessButton } from "@/components/expenses/ReceiptAccessButton";

type ApprovalQueueProps = {
  companyCurrency: string;
};

type ApprovalsResponse = {
  approvals: ApprovalRequestItem[];
};

export function ApprovalQueue({ companyCurrency }: ApprovalQueueProps) {
  const { showToast } = useToast();
  const { data, mutate } = useSWR<ApprovalsResponse>("/api/approvals");
  const [selectedAction, setSelectedAction] = useState<{
    id: string;
    decision: "APPROVED" | "REJECTED";
  } | null>(null);

  const approvals = data?.approvals ?? [];

  return (
    <>
      <Table
        data={approvals}
        rowKey={(approval) => approval.id}
        emptyState="You do not have any approval requests assigned right now."
        columns={[
          {
            key: "subject",
            header: "Approval Subject",
            sortable: true,
            render: (approval) => approval.expense.description
          },
          {
            key: "owner",
            header: "Request Owner",
            sortable: true,
            render: (approval) => approval.expense.employee.name
          },
          {
            key: "category",
            header: "Category",
            sortable: true,
            render: (approval) => approval.expense.category
          },
          {
            key: "status",
            header: "Request Status",
            sortable: true,
            render: (approval) => (
              <Badge
                tone={
                  approval.status === "APPROVED"
                    ? "green"
                    : approval.status === "REJECTED"
                      ? "red"
                      : "blue"
                }
              >
                {approval.status}
              </Badge>
            )
          },
          {
            key: "originalAmount",
            header: "Original Amount",
            render: (approval) =>
              formatCurrencyValue(approval.expense.amount, approval.expense.currency)
          },
          {
            key: "companyAmount",
            header: "Total Amount",
            render: (approval) =>
              formatCurrencyValue(
                approval.expense.amountInCompanyCurrency,
                companyCurrency
              )
          },
          {
            key: "receipt",
            header: "Receipt",
            render: (approval) => (
              <ReceiptAccessButton
                expenseId={approval.expense.id}
                receiptUrl={approval.expense.receiptUrl}
              />
            )
          },
          {
            key: "actions",
            header: "Actions",
            render: (approval) => (
              <div
                className="flex flex-wrap gap-2"
                onClick={(event) => event.stopPropagation()}
              >
                {approval.status === "PENDING" && approval.expense.status === "SUBMITTED" ? (
                  <>
                    <Button
                      type="button"
                      variant="success"
                      onClick={() =>
                        setSelectedAction({
                          id: approval.id,
                          decision: "APPROVED"
                        })
                      }
                    >
                      Approve
                    </Button>
                    <Button
                      type="button"
                      variant="danger"
                      onClick={() =>
                        setSelectedAction({
                          id: approval.id,
                          decision: "REJECTED"
                        })
                      }
                    >
                      Reject
                    </Button>
                  </>
                ) : null}
                <Link
                  href={`${APP_ROUTES.expenses}/${approval.expense.id}`}
                  className="inline-flex h-10 items-center rounded-control border border-brand-primary px-3 text-body font-medium text-brand-primary transition hover:bg-brand-rowHover"
                >
                  View Details
                </Link>
              </div>
            )
          }
        ]}
      />

      <ApprovalActionModal
        open={Boolean(selectedAction)}
        decision={selectedAction?.decision ?? "APPROVED"}
        onClose={() => setSelectedAction(null)}
        onConfirm={async (comments) => {
          if (!selectedAction) {
            return;
          }

          const response = await fetch(`/api/approvals/${selectedAction.id}`, {
            method: "PATCH",
            headers: {
              "Content-Type": "application/json"
            },
            body: JSON.stringify({
              decision: selectedAction.decision,
              comments
            })
          });

          const result = (await response.json()) as { message: string };

          if (!response.ok) {
            showToast({
              title: "Action failed",
              description: result.message,
              tone: "error"
            });
            return;
          }

          showToast({
            title:
              selectedAction.decision === "APPROVED"
                ? "Expense approved"
                : "Expense rejected",
            description: "The queue was updated successfully.",
            tone: "success"
          });
          setSelectedAction(null);
          await mutate();
        }}
      />
    </>
  );
}
