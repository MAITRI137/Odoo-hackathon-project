"use client";

import Link from "next/link";
import useSWR from "swr";

import type { DashboardSummary } from "@/types";
import { useAppSession } from "@/components/providers/SessionContextProvider";
import { Card } from "@/components/ui/Card";
import { Skeleton } from "@/components/ui/Skeleton";
import { formatCurrencyValue } from "@/lib/utils";
import { APP_ROUTES, SWR_REFRESH_MS } from "@/lib/constants";

type SummaryResponse = {
  summary: DashboardSummary;
};

const emptySummary: DashboardSummary = {
  draft: { count: 0, total: 0 },
  submitted: { count: 0, total: 0 },
  approved: { count: 0, total: 0 },
  rejected: { count: 0, total: 0 }
};

export default function DashboardPage() {
  const { user } = useAppSession();
  const { data, isLoading } = useSWR<SummaryResponse>("/api/dashboard/summary", {
    refreshInterval: SWR_REFRESH_MS
  });

  if (!user) {
    return null;
  }

  const summary = data?.summary ?? emptySummary;

  const cards = [
    {
      label: "Draft",
      count: summary.draft.count,
      total: summary.draft.total
    },
    {
      label: "Submitted",
      count: summary.submitted.count,
      total: summary.submitted.total
    },
    {
      label: "Approved",
      count: summary.approved.count,
      total: summary.approved.total
    },
    {
      label: "Rejected",
      count: summary.rejected.count,
      total: summary.rejected.total
    }
  ];

  const primaryLink =
    user.role === "ADMIN"
      ? APP_ROUTES.adminUsers
      : user.role === "MANAGER"
        ? APP_ROUTES.managerApprovals
        : APP_ROUTES.employeeExpenses;

  return (
    <div className="space-y-6">
      <section className="page-hero relative overflow-hidden px-6 py-7 md:px-8">
        <div className="section-orb right-10 top-8 h-24 w-24 bg-brand-accent/20" />
        <div className="section-orb bottom-6 left-8 h-20 w-20 bg-brand-primary/20" />
        <div className="golden-grid relative">
          <div>
            <p className="text-caption font-semibold uppercase tracking-[0.22em] text-brand-accent">
              Live Workspace
            </p>
            <h1 className="mt-3 max-w-2xl text-[28px] font-bold leading-[1.2] text-brand-text">
              Expense operations, approvals, and audit visibility in one calm workspace.
            </h1>
            <p className="mt-3 max-w-xl text-body text-brand-muted">
              ExpenseFlow keeps reimbursements structured, traceable, and easy to act on for
              employees, managers, and admins.
            </p>
          </div>
          <div className="rounded-[18px] border border-white/60 bg-white/60 p-5 shadow-glass backdrop-blur-xl">
            <p className="text-caption font-semibold uppercase tracking-[0.18em] text-brand-muted">
              Current Company
            </p>
            <p className="mt-3 text-heading-lg text-brand-text">{user.companyName}</p>
            <p className="mt-2 text-body text-brand-muted">
              Base currency: {user.companyCurrency} | Country: {user.companyCountry}
            </p>
          </div>
        </div>
      </section>

      <Card title="Overview" subtitle="Live totals in your company base currency.">
        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
          {cards.map((card) => (
            <div
              key={card.label}
              className="rounded-[18px] border border-white/60 bg-white/70 p-4 shadow-glass backdrop-blur-lg"
            >
              {isLoading ? (
                <div className="space-y-3">
                  <Skeleton className="h-4 w-24" />
                  <Skeleton className="h-7 w-28" />
                  <Skeleton className="h-4 w-16" />
                </div>
              ) : (
                <>
                  <p className="text-caption uppercase tracking-[0.16em] text-brand-muted">
                    {card.label}
                  </p>
                  <p className="mt-2 text-heading-lg text-brand-text">
                    {formatCurrencyValue(card.total, user.companyCurrency)}
                  </p>
                  <p className="mt-1 text-body text-brand-muted">
                    {card.count} record{card.count === 1 ? "" : "s"}
                  </p>
                </>
              )}
            </div>
          ))}
        </div>
      </Card>

      <Card title="Next Step" subtitle="Jump straight into the work that matters most.">
        <div className="flex flex-wrap items-center gap-3">
          <Link
            href={primaryLink}
            className="inline-flex rounded-control bg-brand-primary px-4 py-2 text-body font-medium text-white transition hover:bg-brand-primaryHover"
          >
            Open workspace
          </Link>
          {user.role === "EMPLOYEE" ? (
            <Link
              href={APP_ROUTES.employeeNewExpense}
              className="inline-flex rounded-control border border-brand-primary px-4 py-2 text-body font-medium text-brand-primary transition hover:bg-brand-rowHover"
            >
              Create expense
            </Link>
          ) : null}
        </div>
      </Card>
    </div>
  );
}
