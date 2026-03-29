"use client";

import Link from "next/link";

import { useAppSession } from "@/components/providers/SessionContextProvider";
import { Card } from "@/components/ui/Card";
import { ApprovalQueue } from "@/components/approvals/ApprovalQueue";
import { RoleGate } from "@/components/layout/RoleGate";

export default function ManagerApprovalsPage() {
  const { user } = useAppSession();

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
              Manager Workspace
            </p>
            <h1 className="mt-3 text-[28px] font-bold leading-[1.2] text-brand-text">
              Review requests quickly, keep team spending visible, and move approvals forward with confidence.
            </h1>
          </div>
          <div className="rounded-[18px] border border-white/60 bg-white/60 p-5 shadow-glass backdrop-blur-xl">
            <p className="text-caption uppercase tracking-[0.16em] text-brand-muted">Company Currency</p>
            <p className="mt-2 text-heading-lg text-brand-text">{user.companyCurrency}</p>
            <p className="mt-1 text-body text-brand-muted">{user.companyName}</p>
          </div>
        </div>
      </section>

      <div className="page-tabs">
        <Link
          href="/manager/approvals"
          className="page-tab page-tab-active"
        >
          My Approvals
        </Link>
        <Link
          href="/manager/team-expenses"
          className="page-tab"
        >
          My Team&apos;s Expenses
        </Link>
      </div>
      <Card title="Approvals Queue" subtitle="Approve or reject items assigned to you.">
        <ApprovalQueue companyCurrency={user.companyCurrency} />
      </Card>
      </div>
    </RoleGate>
  );
}
