"use client";

import { useState } from "react";

import type { CompanyUser } from "@/types";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { Modal } from "@/components/ui/Modal";
import { Table } from "@/components/ui/Table";
import { CreateUserModal } from "@/components/admin/CreateUserModal";
import { PasswordRevealModal } from "@/components/admin/PasswordRevealModal";
import { useToast } from "@/components/ui/Toast";

type UserTableProps = {
  users: CompanyUser[];
  onRefresh: () => Promise<void>;
};

export function UserTable({ users, onRefresh }: UserTableProps) {
  const { showToast } = useToast();
  const [editingUser, setEditingUser] = useState<CompanyUser | null>(null);
  const [deletingUser, setDeletingUser] = useState<CompanyUser | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);
  const [sendingPasswordUserId, setSendingPasswordUserId] = useState<string | null>(null);
  const [passwordDialog, setPasswordDialog] = useState<{
    email: string;
    password: string;
    description: string;
  } | null>(null);

  const managers = users.filter((user) => user.role === "MANAGER");

  return (
    <>
      <Table
        data={users}
        rowKey={(user) => user.id}
        emptyState="No employees or managers have been added yet."
        columns={[
          {
            key: "name",
            header: "Name",
            sortable: true
          },
          {
            key: "email",
            header: "Email",
            sortable: true
          },
          {
            key: "role",
            header: "Role",
            sortable: true,
            render: (user) => (
              <Badge tone={user.role === "MANAGER" ? "purple" : "blue"}>{user.role}</Badge>
            )
          },
          {
            key: "managerName",
            header: "Manager",
            sortable: true,
            render: (user) => user.managerName ?? "-"
          },
          {
            key: "actions",
            header: "Actions",
            render: (user) => (
              user.role === "ADMIN" ? (
                <Badge tone="gray">Protected</Badge>
              ) : (
                <div className="flex flex-wrap items-center gap-2">
                  <Button
                    type="button"
                    variant="secondary"
                    className="min-w-[78px]"
                    onClick={() => setEditingUser(user)}
                  >
                    Edit
                  </Button>
                  <Button
                    type="button"
                    variant="ghost"
                    className="min-w-[128px]"
                    loading={sendingPasswordUserId === user.id}
                    onClick={async () => {
                      setSendingPasswordUserId(user.id);

                      try {
                        const response = await fetch(`/api/users/${user.id}/send-password`, {
                          method: "POST"
                        });
                        const result = (await response.json()) as {
                          message: string;
                          temporaryPassword?: string;
                        };

                        if (!response.ok) {
                          showToast({
                            title: "Could not send password",
                            description: result.message,
                            tone: "error"
                          });
                          return;
                        }

                        if (result.temporaryPassword) {
                          setPasswordDialog({
                            email: user.email,
                            password: result.temporaryPassword,
                            description:
                              "Share this password securely with the user. It will remain visible until you close this dialog."
                          });
                        } else {
                          showToast({
                            title: "Password refreshed",
                            description: result.message,
                            tone: "success"
                          });
                        }
                      } finally {
                        setSendingPasswordUserId(null);
                      }
                    }}
                  >
                    Send Password
                  </Button>
                  <Button
                    type="button"
                    variant="danger"
                    className="min-w-[78px]"
                    onClick={() => setDeletingUser(user)}
                  >
                    Delete
                  </Button>
                </div>
              )
            )
          }
        ]}
      />

      <CreateUserModal
        open={Boolean(editingUser)}
        onClose={() => setEditingUser(null)}
        managers={managers}
        editingUser={editingUser}
        onSuccess={onRefresh}
      />

      <Modal
        open={Boolean(deletingUser)}
        onClose={() => {
          if (!isDeleting) {
            setDeletingUser(null);
          }
        }}
        title="Delete User"
        description={
          deletingUser
            ? `Delete ${deletingUser.name}\u2019s account. Users with expense history, approval history, or rule assignments cannot be deleted.`
            : undefined
        }
        className="max-w-lg"
      >
        <div className="space-y-5">
          <div className="rounded-[16px] border border-brand-warning/25 bg-brand-warning/10 px-4 py-3 text-body text-brand-text">
            This action removes the user&apos;s account. If they currently manage teammates, those employees will become unassigned.
          </div>
          <div className="flex justify-end gap-3">
            <Button
              type="button"
              variant="secondary"
              onClick={() => setDeletingUser(null)}
              disabled={isDeleting}
            >
              Cancel
            </Button>
            <Button
              type="button"
              variant="danger"
              loading={isDeleting}
              onClick={async () => {
                if (!deletingUser) {
                  return;
                }

                setIsDeleting(true);

                try {
                  const response = await fetch(`/api/users/${deletingUser.id}`, {
                    method: "DELETE"
                  });
                  const result = (await response.json()) as { message: string };

                  if (!response.ok) {
                    showToast({
                      title: "Could not delete user",
                      description: result.message,
                      tone: "error"
                    });
                    return;
                  }

                  showToast({
                    title: "User deleted",
                    description: result.message,
                    tone: "success"
                  });
                  setDeletingUser(null);
                  await onRefresh();
                } finally {
                  setIsDeleting(false);
                }
              }}
            >
              Delete User
            </Button>
          </div>
        </div>
      </Modal>

      <PasswordRevealModal
        open={Boolean(passwordDialog)}
        email={passwordDialog?.email ?? ""}
        password={passwordDialog?.password ?? ""}
        description={passwordDialog?.description ?? ""}
        onClose={() => setPasswordDialog(null)}
      />
    </>
  );
}
