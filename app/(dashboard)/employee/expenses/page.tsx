"use client";

import Link from "next/link";
import useSWR from "swr";

import type { DashboardSummary, ExpenseListItem } from "@/types";
import { useAppSession } from "@/components/providers/SessionContextProvider";
import { Card } from "@/components/ui/Card";
import { Skeleton } from "@/components/ui/Skeleton";
import { ExpenseTable } from "@/components/expenses/ExpenseTable";
import { RoleGate } from "@/components/layout/RoleGate";
import { formatCurrencyValue } from "@/lib/utils";
import { SWR_REFRESH_MS } from "@/lib/constants";

type SummaryResponse = {
  summary: DashboardSummary;
};

type ExpensesResponse = {
  expenses: ExpenseListItem[];
};

export default function EmployeeExpensesPage() {
  const { user } = useAppSession();
  const { data: summaryData, isLoading: summaryLoading } = useSWR<SummaryResponse>(
    "/api/dashboard/summary",
    {
      refreshInterval: SWR_REFRESH_MS
    }
  );
  const { data: expenseData, isLoading: expensesLoading } = useSWR<ExpensesResponse>(
    "/api/expenses",
    {
      refreshInterval: SWR_REFRESH_MS
    }
  );

  if (!user) {
    return null;
  }

  const cards = [
    {
      title: "To Submit",
      count: summaryData?.summary.toSubmit?.count ?? 0,
      total: summaryData?.summary.toSubmit?.total ?? 0
    },
    {
      title: "Waiting Approval",
      count: summaryData?.summary.waitingApproval?.count ?? 0,
      total: summaryData?.summary.waitingApproval?.total ?? 0
    },
    {
      title: "Approved This Month",
      count: summaryData?.summary.approvedThisMonth?.count ?? 0,
      total: summaryData?.summary.approvedThisMonth?.total ?? 0
    }
  ];

  return (
    <RoleGate roles={["EMPLOYEE"]}>
      <div className="space-y-6">
      <section className="page-hero px-6 py-7 md:px-8">
        <div className="golden-grid">
          <div>
            <p className="text-caption font-semibold uppercase tracking-[0.2em] text-brand-accent">
              Employee Workspace
            </p>
            <h1 className="mt-3 text-[28px] font-bold leading-[1.2] text-brand-text">
              Submit expenses fast, track status clearly, and keep every receipt in one place.
            </h1>
          </div>
          <div className="rounded-[18px] border border-white/60 bg-white/60 p-5 shadow-glass backdrop-blur-xl">
            <p className="text-caption uppercase tracking-[0.16em] text-brand-muted">Company Base Currency</p>
            <p className="mt-2 text-heading-lg text-brand-text">{user.companyCurrency}</p>
            <p className="mt-1 text-body text-brand-muted">{user.companyName}</p>
          </div>
        </div>
      </section>

      <div className="grid gap-4 md:grid-cols-3">
        {cards.map((card) => (
          <Card key={card.title}>
            {summaryLoading ? (
              <div className="space-y-3">
                <Skeleton className="h-4 w-24" />
                <Skeleton className="h-7 w-36" />
                <Skeleton className="h-4 w-16" />
              </div>
            ) : (
              <>
                <p className="text-caption uppercase tracking-[0.16em] text-brand-muted">
                  {card.title}
                </p>
                <p className="mt-2 text-heading-lg text-brand-text">
                  {formatCurrencyValue(card.total, user.companyCurrency)}
                </p>
                <p className="mt-1 text-body text-brand-muted">
                  {card.count} expense{card.count === 1 ? "" : "s"}
                </p>
              </>
            )}
          </Card>
        ))}
      </div>

      <Card title="My Expenses" subtitle="Track drafts, submissions, and final outcomes.">
        <div className="mb-4 flex justify-end">
          <Link
            href="/employee/expenses/new"
            className="inline-flex rounded-control bg-brand-primary px-4 py-2 text-body font-medium text-white transition hover:bg-brand-primaryHover"
          >
            New Expense
          </Link>
        </div>
        {expensesLoading ? (
          <div className="space-y-3">
            <Skeleton className="h-12 w-full" />
            <Skeleton className="h-12 w-full" />
            <Skeleton className="h-12 w-full" />
          </div>
        ) : (
          <ExpenseTable
            expenses={expenseData?.expenses ?? []}
            companyCurrency={user.companyCurrency}
          />
        )}
      </Card>
      </div>
    </RoleGate>
  );
}
