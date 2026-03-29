"use client";

import { useState } from "react";
import useSWR from "swr";

import type { ApprovalRuleItem, CompanyUser } from "@/types";
import { Card } from "@/components/ui/Card";
import { Modal } from "@/components/ui/Modal";
import { ApprovalRuleList } from "@/components/admin/ApprovalRuleList";
import { ApprovalRuleForm } from "@/components/admin/ApprovalRuleForm";
import { CreateUserModal } from "@/components/admin/CreateUserModal";
import { useToast } from "@/components/ui/Toast";
import { RoleGate } from "@/components/layout/RoleGate";

type RulesResponse = {
  rules: ApprovalRuleItem[];
};

type UsersResponse = {
  users: CompanyUser[];
};

export default function ApprovalRulesPage() {
  const { showToast } = useToast();
  const { data: rulesData, mutate: mutateRules } = useSWR<RulesResponse>("/api/approval-rules");
  const { data: usersData, mutate: mutateUsers } = useSWR<UsersResponse>("/api/users");
  const [editingRule, setEditingRule] = useState<ApprovalRuleItem | null>(null);
  const [createApproverQuery, setCreateApproverQuery] = useState<string | null>(null);

  const users = usersData?.users ?? [];
  const managers = users.filter((user) => user.role === "MANAGER");

  return (
    <RoleGate roles={["ADMIN"]}>
      <div className="space-y-6">
      <section className="page-hero px-6 py-7 md:px-8">
        <div className="golden-grid">
          <div>
            <p className="text-caption font-semibold uppercase tracking-[0.2em] text-brand-accent">
              Approval Design
            </p>
            <h1 className="mt-3 text-[28px] font-bold leading-[1.2] text-brand-text">
              Shape multi-step approval flows that stay understandable even when the rule logic gets powerful.
            </h1>
          </div>
          <div className="rounded-[18px] border border-white/60 bg-white/60 p-5 shadow-glass backdrop-blur-xl">
            <p className="text-caption uppercase tracking-[0.16em] text-brand-muted">Active Rules</p>
            <p className="mt-2 text-heading-lg text-brand-text">{rulesData?.rules.length ?? 0}</p>
            <p className="mt-1 text-body text-brand-muted">Conditional and manager-first workflows supported</p>
          </div>
        </div>
      </section>

      <Card title="Approval Rules" subtitle="Configure sequential, parallel, conditional, and manager-first flows.">
        <ApprovalRuleList
          rules={rulesData?.rules ?? []}
          onEdit={setEditingRule}
          onDelete={async (ruleId) => {
            const response = await fetch(`/api/approval-rules/${ruleId}`, {
              method: "DELETE"
            });
            const result = (await response.json()) as { message: string };

            if (!response.ok) {
              showToast({
                title: "Could not delete rule",
                description: result.message,
                tone: "error"
              });
              return;
            }

            showToast({
              title: "Rule deleted",
              description: "The rule has been removed successfully.",
              tone: "success"
            });
            await mutateRules();
          }}
        />
      </Card>

      <Modal
        open={Boolean(editingRule)}
        onClose={() => setEditingRule(null)}
        title="Edit Approval Rule"
        description="Update the workflow definition and save the changes."
        className="max-w-4xl"
      >
        {editingRule ? (
          <ApprovalRuleForm
            rule={editingRule}
            users={users}
            onSaved={async () => {
              await mutateRules();
              setEditingRule(null);
            }}
            onRequestCreateApprover={(query) => setCreateApproverQuery(query)}
          />
        ) : null}
      </Modal>

      <CreateUserModal
        open={Boolean(createApproverQuery)}
        onClose={() => setCreateApproverQuery(null)}
        managers={managers}
        onSuccess={async () => {
          await mutateUsers();
          await mutateRules();
        }}
        defaultRole="MANAGER"
        prefillName={createApproverQuery ?? undefined}
      />
      </div>
    </RoleGate>
  );
}
