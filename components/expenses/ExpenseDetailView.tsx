"use client";

import Link from "next/link";
import { useState } from "react";
import useSWR from "swr";
import { useSWRConfig } from "swr";

import type {
  ApprovalRequestItem,
  AuditLogItem,
  ExpenseListItem
} from "@/types";
import { APP_ROUTES, SWR_REFRESH_MS } from "@/lib/constants";
import {
  buildExpenseReceiptUrl,
  formatCurrencyValue,
  formatDateLabel,
  formatDateTimeLabel,
  getReceiptMimeType
} from "@/lib/utils";
import { useAppSession } from "@/components/providers/SessionContextProvider";
import { AuditLogTimeline } from "@/components/expenses/AuditLogTimeline";
import { ExpenseForm } from "@/components/expenses/ExpenseForm";
import { ReceiptPreviewPanel } from "@/components/expenses/ReceiptPreviewPanel";
import { ExpenseStatusPipeline } from "@/components/expenses/ExpenseStatusPipeline";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { useToast } from "@/components/ui/Toast";

type ExpenseDetailResponse = {
  expense: ExpenseListItem & {
    approvalRequests: ApprovalRequestItem[];
    auditLogs: AuditLogItem[];
    employee: {
      id: string;
      name: string;
      email: string;
    };
  };
};

type ExpenseDetailViewProps = {
  expenseId: string;
};

function getStatusTone(status: ExpenseListItem["status"]) {
  switch (status) {
    case "APPROVED":
      return "green";
    case "REJECTED":
      return "red";
    case "SUBMITTED":
      return "blue";
    default:
      return "gray";
  }
}

export function ExpenseDetailView({ expenseId }: ExpenseDetailViewProps) {
  const { user } = useAppSession();
  const { mutate: mutateGlobal } = useSWRConfig();
  const { showToast } = useToast();
  const { data, mutate } = useSWR<ExpenseDetailResponse>(`/api/expenses/${expenseId}`, {
    refreshInterval: SWR_REFRESH_MS
  });
  const [editing, setEditing] = useState(false);

  if (!user || !data?.expense) {
    return null;
  }

  const expense = data.expense;
  const receiptSrc = expense.receiptUrl ? buildExpenseReceiptUrl(expense.id) : null;
  const receiptMimeType = getReceiptMimeType(expense.receiptUrl);
  const canEdit =
    user.role === "EMPLOYEE" &&
    expense.employee.id === user.id &&
    expense.status === "DRAFT";

  if (editing && canEdit) {
    return (
      <ExpenseForm
        mode="edit"
        expenseId={expense.id}
        initialValues={{
          description: expense.description,
          category: expense.category,
          amount: expense.amount,
          currency: expense.currency,
          date: expense.date,
          remarks: expense.remarks,
          receiptUrl: expense.receiptUrl
        }}
      />
    );
  }

  const backHref =
    user.role === "ADMIN"
      ? APP_ROUTES.adminExpenses
      : user.role === "MANAGER"
        ? APP_ROUTES.managerTeamExpenses
        : APP_ROUTES.employeeExpenses;

  return (
    <div className="space-y-6">
      <section className="page-hero px-6 py-7 md:px-8">
        <div className="golden-grid">
          <div>
            <p className="text-caption font-semibold uppercase tracking-[0.2em] text-brand-accent">
              Expense Detail
            </p>
            <h1 className="mt-3 text-[28px] font-bold leading-[1.2] text-brand-text">
              {expense.description}
            </h1>
            <p className="mt-3 max-w-2xl text-body text-brand-muted">
              Submitted by {expense.employee.name}. Review the receipt, conversion snapshot,
              approval sequence, and the full audit trail in one place.
            </p>
          </div>
          <div className="rounded-[18px] border border-white/60 bg-white/60 p-5 shadow-glass backdrop-blur-xl">
            <p className="text-caption uppercase tracking-[0.16em] text-brand-muted">Current Status</p>
            <div className="mt-2">
              <Badge tone={getStatusTone(expense.status)}>{expense.status}</Badge>
            </div>
            <p className="mt-3 text-heading-md text-brand-text">
              {formatCurrencyValue(expense.amountInCompanyCurrency, user.companyCurrency)}
            </p>
            <p className="mt-1 text-body text-brand-muted">
              {formatCurrencyValue(expense.amount, expense.currency)} on {formatDateLabel(expense.date)}
            </p>
            <p className="mt-3 text-caption text-brand-muted">
              {expense.receiptUrl ? "Receipt attached and available to review." : "No receipt attached."}
            </p>
          </div>
        </div>
      </section>

      <Card title={expense.description} subtitle={`${expense.category} expense`}>
        <div className="space-y-5">
          <ExpenseStatusPipeline status={expense.status} />
          <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
            <div>
              <p className="text-caption uppercase tracking-[0.16em] text-brand-muted">
                Submitted By
              </p>
              <p className="mt-1 text-body text-brand-text">{expense.employee.name}</p>
            </div>
            <div>
              <p className="text-caption uppercase tracking-[0.16em] text-brand-muted">Category</p>
              <p className="mt-1 text-body text-brand-text">{expense.category}</p>
            </div>
            <div>
              <p className="text-caption uppercase tracking-[0.16em] text-brand-muted">Date</p>
              <p className="mt-1 text-body text-brand-text">{formatDateLabel(expense.date)}</p>
            </div>
            <div>
              <p className="text-caption uppercase tracking-[0.16em] text-brand-muted">
                Original Amount
              </p>
              <p className="mt-1 text-body text-brand-text">
                {formatCurrencyValue(expense.amount, expense.currency)}
              </p>
            </div>
            <div>
              <p className="text-caption uppercase tracking-[0.16em] text-brand-muted">
                Company Amount
              </p>
              <p className="mt-1 text-body text-brand-text">
                {formatCurrencyValue(expense.amountInCompanyCurrency, user.companyCurrency)}
              </p>
            </div>
            <div>
              <p className="text-caption uppercase tracking-[0.16em] text-brand-muted">
                Exchange Rate
              </p>
              <p className="mt-1 text-body text-brand-text">{expense.exchangeRate.toFixed(4)}</p>
            </div>
            <div className="xl:col-span-3">
              <p className="text-caption uppercase tracking-[0.16em] text-brand-muted">
                Remarks
              </p>
              <p className="mt-1 text-body text-brand-text">{expense.remarks ?? "-"}</p>
            </div>
          </div>

          {receiptSrc ? (
            <ReceiptPreviewPanel
              src={receiptSrc}
              mimeType={receiptMimeType}
              title="Submitted receipt"
              hint="Open the full-size receipt without leaving this review screen."
            />
          ) : null}

          {canEdit ? (
            <div className="flex flex-wrap gap-3">
              <Button type="button" variant="secondary" onClick={() => setEditing(true)}>
                Edit Draft
              </Button>
              <Button
                type="button"
                onClick={async () => {
                  const response = await fetch(`/api/expenses/${expense.id}/submit`, {
                    method: "POST"
                  });
                  const result = (await response.json()) as { message: string };

                  if (!response.ok) {
                    showToast({
                      title: "Could not submit expense",
                      description: result.message,
                      tone: "error"
                    });
                    return;
                  }

                  showToast({
                    title: "Expense submitted",
                    description: "The approval workflow has started.",
                    tone: "success"
                  });
                  await Promise.all([
                    mutate(),
                    mutateGlobal("/api/expenses"),
                    mutateGlobal("/api/dashboard/summary")
                  ]);
                }}
              >
                Submit
              </Button>
            </div>
          ) : null}
        </div>
      </Card>

      <div className="grid gap-6 xl:grid-cols-[1.1fr_1fr]">
        <Card
          title="Approval Requests"
          subtitle="Current approver decisions and sequence."
        >
          <div className="space-y-3">
            {expense.approvalRequests.map((approval) => (
              <div
                key={approval.id}
                className="rounded-[16px] border border-brand-line bg-brand-rowAlt/75 p-4"
              >
                <div className="flex items-center justify-between gap-3">
                  <div>
                    <p className="text-body font-semibold text-brand-text">
                      {approval.approver.name}
                    </p>
                    <p className="text-caption text-brand-muted">
                      Sequence {approval.sequence}
                    </p>
                  </div>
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
                </div>
                {approval.comments ? (
                  <p className="mt-2 text-body text-brand-text">{approval.comments}</p>
                ) : null}
                <p className="mt-2 text-caption text-brand-muted">
                  {approval.actionedAt
                    ? `Actioned at ${formatDateTimeLabel(approval.actionedAt)}`
                    : `Pending since ${formatDateTimeLabel(approval.createdAt)}`}
                </p>
              </div>
            ))}
            {!expense.approvalRequests.length ? (
              <p className="text-body text-brand-muted">
                Approval requests will appear after the expense is submitted.
              </p>
            ) : null}
          </div>
        </Card>

        <Card
          title="Quick Links"
          subtitle="Jump back to the workspace that matches your role."
        >
          <div className="flex flex-wrap gap-3">
            <Link href={backHref} className="page-tab page-tab-active">
              Back to workspace
            </Link>
            {user.role === "EMPLOYEE" ? (
              <Link href={APP_ROUTES.employeeNewExpense} className="page-tab">
                Create new expense
              </Link>
            ) : null}
          </div>
        </Card>
      </div>

      <Card
        title="Audit Log / Approval History"
        subtitle="Live workflow history with automatic refresh."
      >
        <AuditLogTimeline logs={expense.auditLogs} />
      </Card>
    </div>
  );
}
