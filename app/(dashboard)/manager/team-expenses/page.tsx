"use client";

import Link from "next/link";
import useSWR from "swr";

import type { ExpenseListItem } from "@/types";
import { useAppSession } from "@/components/providers/SessionContextProvider";
import { Card } from "@/components/ui/Card";
import { Skeleton } from "@/components/ui/Skeleton";
import { ExpenseTable } from "@/components/expenses/ExpenseTable";
import { RoleGate } from "@/components/layout/RoleGate";

type ExpensesResponse = {
  expenses: ExpenseListItem[];
};

export default function TeamExpensesPage() {
  const { user } = useAppSession();
  const { data, isLoading } = useSWR<ExpensesResponse>("/api/expenses");

  if (!user) {
    return null;
  }

  return (
    <RoleGate roles={["MANAGER"]}>
      <div className="space-y-6">
      <section className="page-hero px-6 py-7 md:px-8">
        <div className="golden-grid">
          <div>
            <p className="text-caption font-semibold uppercase tracking-[0.2em] text-brand-accent">
              Team Visibility
            </p>
            <h1 className="mt-3 text-[28px] font-bold leading-[1.2] text-brand-text">
              Monitor every team expense with cleaner status visibility and less back-and-forth.
            </h1>
          </div>
          <div className="rounded-[18px] border border-white/60 bg-white/60 p-5 shadow-glass backdrop-blur-xl">
            <p className="text-caption uppercase tracking-[0.16em] text-brand-muted">My Team</p>
            <p className="mt-2 text-heading-lg text-brand-text">
              {data?.expenses.length ?? 0} records
            </p>
            <p className="mt-1 text-body text-brand-muted">
              Read-only visibility for direct-report expenses
            </p>
          </div>
        </div>
      </section>

      <div className="page-tabs">
        <Link
          href="/manager/approvals"
          className="page-tab"
        >
          My Approvals
        </Link>
        <Link
          href="/manager/team-expenses"
          className="page-tab page-tab-active"
        >
          My Team&apos;s Expenses
        </Link>
      </div>
      <Card title="Team Expenses" subtitle="Read-only visibility into expenses submitted by your direct reports.">
        {isLoading ? (
          <div className="space-y-3">
            <Skeleton className="h-12 w-full" />
            <Skeleton className="h-12 w-full" />
            <Skeleton className="h-12 w-full" />
          </div>
        ) : (
          <ExpenseTable
            expenses={data?.expenses ?? []}
            companyCurrency={user.companyCurrency}
            basePath="/expenses"
          />
        )}
      </Card>
      </div>
    </RoleGate>
  );
}
