"use client";

import { useRouter } from "next/navigation";

import type { ApprovalRuleItem } from "@/types";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { Badge } from "@/components/ui/Badge";

type ApprovalRuleListProps = {
  rules: ApprovalRuleItem[];
  onEdit: (rule: ApprovalRuleItem) => void;
  onDelete: (ruleId: string) => Promise<void>;
};

export function ApprovalRuleList({
  rules,
  onEdit,
  onDelete
}: ApprovalRuleListProps) {
  const router = useRouter();

  return (
    <div className="space-y-4">
      <div className="flex justify-end">
        <Button type="button" onClick={() => router.push("/admin/approval-rules/new")}>
          New Rule
        </Button>
      </div>
      {rules.map((rule) => (
        <Card
          key={rule.id}
          title={rule.name}
          subtitle={rule.description ?? "No description provided."}
          className="overflow-hidden"
        >
          <div className="flex flex-wrap gap-2">
            <Badge tone="purple">
              {rule.isSequential ? "Sequential" : "Parallel"}
            </Badge>
            {rule.isManagerApprover ? <Badge tone="blue">Manager First</Badge> : null}
            {rule.minimumApprovalPercentage !== null ? (
              <Badge tone="green">{rule.minimumApprovalPercentage}% threshold</Badge>
            ) : null}
          </div>
          <div className="mt-5 space-y-2">
            {rule.approvers.map((approver) => (
              <div
                key={approver.id}
                className="rounded-[14px] border border-brand-line/80 bg-brand-rowAlt/80 px-3.5 py-3 text-body text-brand-text shadow-[inset_0_1px_0_rgba(255,255,255,0.45)]"
              >
                <span className="font-semibold">Step {approver.sequence}</span>: {approver.approver.name}
                {approver.isRequired ? " (Required)" : ""}
              </div>
            ))}
          </div>
          <div className="mt-5 flex flex-wrap gap-3">
            <Button type="button" variant="secondary" onClick={() => onEdit(rule)}>
              Edit
            </Button>
            <Button type="button" variant="danger" onClick={() => void onDelete(rule.id)}>
              Delete
            </Button>
          </div>
        </Card>
      ))}
      {!rules.length ? (
        <Card
          title="No Rules Yet"
          subtitle="Create your first approval workflow to route submitted expenses."
          className="text-center"
        >
          <div className="mx-auto max-w-md space-y-4">
            <p className="text-body text-brand-muted">
              Start with a manager-first sequential flow, then expand into required approvers or percentage rules if your process needs them.
            </p>
            <div className="flex justify-center">
              <Button type="button" onClick={() => router.push("/admin/approval-rules/new")}>
                Create Rule
              </Button>
            </div>
          </div>
        </Card>
      ) : null}
    </div>
  );
}
