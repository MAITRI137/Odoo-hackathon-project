"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import useSWR from "swr";

import type { CompanyUser } from "@/types";
import { Card } from "@/components/ui/Card";
import { ApprovalRuleForm } from "@/components/admin/ApprovalRuleForm";
import { CreateUserModal } from "@/components/admin/CreateUserModal";
import { RoleGate } from "@/components/layout/RoleGate";

type UsersResponse = {
  users: CompanyUser[];
};

export default function NewApprovalRulePage() {
  const router = useRouter();
  const { data, mutate } = useSWR<UsersResponse>("/api/users");
  const [createApproverQuery, setCreateApproverQuery] = useState<string | null>(null);

  const users = data?.users ?? [];
  const managers = users.filter((user) => user.role === "MANAGER");

  return (
    <RoleGate roles={["ADMIN"]}>
      <div className="space-y-6">
      <Card title="Create Approval Rule" subtitle="Define how submitted expenses move through your organization.">
        <ApprovalRuleForm
          users={users}
          onSaved={async () => {
            await mutate();
            router.push("/admin/approval-rules");
          }}
          onRequestCreateApprover={(query) => setCreateApproverQuery(query)}
        />
      </Card>

      <CreateUserModal
        open={Boolean(createApproverQuery)}
        onClose={() => setCreateApproverQuery(null)}
        managers={managers}
        onSuccess={async () => {
          await mutate();
        }}
        defaultRole="MANAGER"
        prefillName={createApproverQuery ?? undefined}
      />
      </div>
    </RoleGate>
  );
}
