"use client";

import { useState } from "react";
import useSWR from "swr";

import type { CompanyUser } from "@/types";
import { Card } from "@/components/ui/Card";
import { Button } from "@/components/ui/Button";
import { UserTable } from "@/components/admin/UserTable";
import { CreateUserModal } from "@/components/admin/CreateUserModal";
import { RoleGate } from "@/components/layout/RoleGate";

type UsersResponse = {
  users: CompanyUser[];
};

export default function AdminUsersPage() {
  const { data, mutate } = useSWR<UsersResponse>("/api/users");
  const [createOpen, setCreateOpen] = useState(false);
  const [managerCreateQuery, setManagerCreateQuery] = useState<string | null>(null);

  const users = data?.users ?? [];
  const managers = users.filter((user) => user.role === "MANAGER");

  return (
    <RoleGate roles={["ADMIN"]}>
      <div className="space-y-6">
      <section className="page-hero px-6 py-7 md:px-8">
        <div className="golden-grid">
          <div>
            <p className="text-caption font-semibold uppercase tracking-[0.2em] text-brand-accent">
              Admin Workspace
            </p>
            <h1 className="mt-3 text-[28px] font-bold leading-[1.2] text-brand-text">
              Manage reporting lines, roles, and account access with a cleaner company-wide control panel.
            </h1>
          </div>
          <div className="rounded-[18px] border border-white/60 bg-white/60 p-5 shadow-glass backdrop-blur-xl">
            <p className="text-caption uppercase tracking-[0.16em] text-brand-muted">Organization</p>
            <p className="mt-2 text-heading-lg text-brand-text">{users.length} users</p>
            <p className="mt-1 text-body text-brand-muted">Managers: {managers.length}</p>
          </div>
        </div>
      </section>

      <Card title="User Management" subtitle="Create employees and managers, resend passwords, assign reporting lines, and update roles.">
        <div className="mb-4 flex justify-end">
          <Button type="button" onClick={() => setCreateOpen(true)}>
            New User
          </Button>
        </div>
        <UserTable
          users={users}
          onRefresh={async () => {
            await mutate();
          }}
        />
      </Card>

      <CreateUserModal
        open={createOpen}
        onClose={() => setCreateOpen(false)}
        managers={managers}
        onSuccess={async () => {
          await mutate();
        }}
        onRequestCreateManager={(query) => setManagerCreateQuery(query)}
      />

      <CreateUserModal
        open={Boolean(managerCreateQuery)}
        onClose={() => setManagerCreateQuery(null)}
        managers={managers}
        onSuccess={async () => {
          await mutate();
        }}
        defaultRole="MANAGER"
        prefillName={managerCreateQuery ?? undefined}
      />
      </div>
    </RoleGate>
  );
}
