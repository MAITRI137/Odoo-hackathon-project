"use client";

import { useEffect } from "react";
import { z } from "zod";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";

import type { CompanyUser } from "@/types";
import { userCreateSchema } from "@/lib/validators";
import { Modal } from "@/components/ui/Modal";
import { Input } from "@/components/ui/Input";
import { Select } from "@/components/ui/Select";
import { Button } from "@/components/ui/Button";
import { useToast } from "@/components/ui/Toast";

type CreateUserModalProps = {
  open: boolean;
  onClose: () => void;
  managers: CompanyUser[];
  onSuccess: () => Promise<void> | void;
  defaultRole?: "MANAGER" | "EMPLOYEE";
  prefillName?: string;
  editingUser?: CompanyUser | null;
  onRequestCreateManager?: (query: string) => void;
};

const clientUserSchema = z.object({
  name: userCreateSchema.shape.name,
  email: userCreateSchema.shape.email.optional(),
  role: userCreateSchema.shape.role,
  managerId: z.string().nullable().optional()
});

type FormValues = z.infer<typeof clientUserSchema>;

type CreateUserResponse = {
  message: string;
  temporaryPassword?: string;
};

export function CreateUserModal({
  open,
  onClose,
  managers,
  onSuccess,
  defaultRole = "EMPLOYEE",
  prefillName,
  editingUser,
  onRequestCreateManager
}: CreateUserModalProps) {
  const { showToast } = useToast();
  const {
    register,
    handleSubmit,
    setValue,
    watch,
    reset,
    formState: { errors, isSubmitting }
  } = useForm<FormValues>({
    resolver: zodResolver(clientUserSchema),
    defaultValues: {
      name: prefillName ?? editingUser?.name ?? "",
      email: editingUser?.email ?? "",
      role:
        editingUser?.role === "ADMIN"
          ? "EMPLOYEE"
          : (editingUser?.role as "MANAGER" | "EMPLOYEE" | undefined) ?? defaultRole,
      managerId: editingUser?.managerId ?? null
    }
  });

  useEffect(() => {
    reset({
      name: prefillName ?? editingUser?.name ?? "",
      email: editingUser?.email ?? "",
      role:
        editingUser?.role === "ADMIN"
          ? "EMPLOYEE"
          : (editingUser?.role as "MANAGER" | "EMPLOYEE" | undefined) ?? defaultRole,
      managerId: editingUser?.managerId ?? null
    });
  }, [defaultRole, editingUser, prefillName, reset]);

  const role = watch("role");
  const selectableManagers = managers.filter((manager) => manager.id !== editingUser?.id);

  const onSubmit = handleSubmit(async (values) => {
    if (!editingUser && !values.email) {
      showToast({
        title: "Email is required",
        description: "Enter a valid email address to create the user.",
        tone: "error"
      });
      return;
    }

    const url = editingUser ? `/api/users/${editingUser.id}` : "/api/users";
    const method = editingUser ? "PATCH" : "POST";
    const payload = editingUser
      ? {
          name: values.name,
          role: values.role,
          managerId: values.role === "EMPLOYEE" ? values.managerId : null
        }
      : {
          ...values,
          managerId: values.role === "EMPLOYEE" ? values.managerId : null
        };

    const response = await fetch(url, {
      method,
      headers: {
        "Content-Type": "application/json"
      },
      body: JSON.stringify(payload)
    });
    const result = (await response.json()) as CreateUserResponse;

    if (!response.ok) {
      showToast({
        title: editingUser ? "Could not update user" : "Could not create user",
        description: result.message,
        tone: "error"
      });
      return;
    }

    showToast({
      title: editingUser ? "User updated" : "User created",
      description: editingUser
        ? "The user details were updated successfully."
        : result.message,
      tone: "success"
    });

    await onSuccess();
    onClose();
  });

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={editingUser ? "Edit User" : "New User"}
      description={
        editingUser
          ? "Update the user role, manager, and profile information."
          : "Create an employee or manager and send a generated password by email."
      }
    >
      <form className="space-y-4" onSubmit={onSubmit}>
        <Input
          label="Name"
          placeholder="John Doe"
          error={errors.name?.message}
          {...register("name")}
        />
        {!editingUser ? (
          <Input
            label="Email"
            type="email"
            placeholder="john@company.com"
            error={errors.email?.message}
            {...register("email")}
          />
        ) : null}
        <Select
          label="Role"
          value={role}
          onChange={(value) =>
            setValue("role", value as FormValues["role"], { shouldValidate: true })
          }
          options={[
            { label: "Employee", value: "EMPLOYEE" },
            { label: "Manager", value: "MANAGER" }
          ]}
          error={errors.role?.message}
        />
        <Select
          label="Manager"
          value={watch("managerId")}
          onChange={(value) => setValue("managerId", value, { shouldValidate: true })}
          options={selectableManagers.map((manager) => ({
            label: manager.name,
            value: manager.id,
            description: manager.email
          }))}
          error={errors.managerId?.message}
          hint={
            role === "MANAGER"
              ? "Managers do not need a direct manager in this form."
              : "Assign the employee to a direct manager."
          }
          disabled={role === "MANAGER"}
          onCreateAction={role === "EMPLOYEE" ? onRequestCreateManager : undefined}
          createActionLabel="Create new manager"
        />
        <div className="flex justify-end gap-3">
          <Button type="button" variant="secondary" onClick={onClose}>
            Cancel
          </Button>
          <Button type="submit" loading={isSubmitting}>
            {editingUser ? "Save Changes" : "Send Password"}
          </Button>
        </div>
      </form>
    </Modal>
  );
}
