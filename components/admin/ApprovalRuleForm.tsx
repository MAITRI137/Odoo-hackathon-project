"use client";

import { useMemo } from "react";
import { z } from "zod";
import { useFieldArray, useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { ArrowDown, ArrowUp, Plus, Trash2 } from "lucide-react";

import type { ApprovalRuleItem, CompanyUser } from "@/types";
import { approvalRuleSchema } from "@/lib/validators";
import { Input } from "@/components/ui/Input";
import { Select } from "@/components/ui/Select";
import { Button } from "@/components/ui/Button";
import { useToast } from "@/components/ui/Toast";

type ApprovalRuleFormProps = {
  users: CompanyUser[];
  rule?: ApprovalRuleItem;
  onSaved: () => Promise<void> | void;
  onRequestCreateApprover?: (query: string) => void;
};

type ApprovalRuleFormValues = z.input<typeof approvalRuleSchema>;

export function ApprovalRuleForm({
  users,
  rule,
  onSaved,
  onRequestCreateApprover
}: ApprovalRuleFormProps) {
  const { showToast } = useToast();
  const approverOptions = useMemo(
    () =>
      users
        .filter((user) => user.role === "MANAGER" || user.role === "ADMIN")
        .map((user) => ({
          label: user.name,
          value: user.id,
          description: `${user.role} - ${user.email}`
        })),
    [users]
  );

  const {
    register,
    control,
    handleSubmit,
    setValue,
    watch,
    formState: { errors, isSubmitting }
  } = useForm<ApprovalRuleFormValues>({
    resolver: zodResolver(approvalRuleSchema),
    defaultValues: {
      name: rule?.name ?? "",
      description: rule?.description ?? "",
      isManagerApprover: rule?.isManagerApprover ?? false,
      isSequential: rule?.isSequential ?? true,
      minimumApprovalPercentage: rule?.minimumApprovalPercentage ?? null,
      approvers:
        rule?.approvers.map((approver, index) => ({
          approverId: approver.approverId,
          sequence: index + 1,
          isRequired: approver.isRequired
        })) ?? [{ approverId: "", sequence: 1, isRequired: false }]
    }
  });

  const { fields, append, remove, move } = useFieldArray({
    control,
    name: "approvers"
  });

  const watchedApprovers = watch("approvers");
  const isManagerApprover = watch("isManagerApprover");
  const isSequential = watch("isSequential");
  const minimumApprovalPercentage = watch("minimumApprovalPercentage");

  const summary = useMemo(() => {
    const approverLabels = watchedApprovers
      .map((approver, index) => {
        const user = users.find((candidate) => candidate.id === approver.approverId);
        if (!user) {
          return null;
        }

        return approver.isRequired
          ? `${user.name} (Required Override)`
          : `${user.name} (Step ${index + 1})`;
      })
      .filter(Boolean);

    const managerPrefix = isManagerApprover ? "Manager (always first)" : null;
    const flow = [managerPrefix, ...approverLabels].filter(Boolean).join(" -> ");
    const ruleLogic = minimumApprovalPercentage
      ? `${minimumApprovalPercentage}% approval${watchedApprovers.some((approver) => approver.isRequired) ? " or required approver approval" : ""}`
      : watchedApprovers.some((approver) => approver.isRequired)
        ? "Required approver can override the outcome"
        : "Unanimous approval required";

    return `Approval Flow: ${flow || "No approvers selected yet"}. Rule: ${ruleLogic}.`;
  }, [
    isManagerApprover,
    minimumApprovalPercentage,
    users,
    watchedApprovers
  ]);

  const onSubmit = handleSubmit(async (values) => {
    const normalizedValues = {
      ...values,
      minimumApprovalPercentage:
        values.minimumApprovalPercentage === null ||
        Number.isNaN(values.minimumApprovalPercentage)
          ? null
          : Number(values.minimumApprovalPercentage),
      approvers: values.approvers.map((approver: ApprovalRuleFormValues["approvers"][number], index: number) => ({
        ...approver,
        sequence: index + 1
      }))
    };

    const response = await fetch(rule ? `/api/approval-rules/${rule.id}` : "/api/approval-rules", {
      method: rule ? "PATCH" : "POST",
      headers: {
        "Content-Type": "application/json"
      },
      body: JSON.stringify(normalizedValues)
    });
    const result = (await response.json()) as { message: string };

    if (!response.ok) {
      showToast({
        title: "Could not save rule",
        description: result.message,
        tone: "error"
      });
      return;
    }

    showToast({
      title: rule ? "Rule updated" : "Rule created",
      description: "The approval workflow is now active.",
      tone: "success"
    });
    await onSaved();
  });

  return (
    <form className="space-y-6" onSubmit={onSubmit}>
      <Input
        label="Rule Name"
        placeholder="Standard Approval"
        error={errors.name?.message}
        {...register("name")}
      />
      <label className="flex flex-col gap-1.5">
        <span className="text-[13px] font-semibold text-brand-text">Description</span>
        <textarea
          rows={4}
          className="rounded-control border border-brand-line px-3 py-3 text-body outline-none focus:ring-2 focus:ring-brand-primary/25"
          placeholder="Optional guidance for approvers"
          {...register("description")}
        />
      </label>

      <div className="grid gap-4 rounded-card border border-brand-line bg-brand-rowAlt p-4 md:grid-cols-2">
        <label className="flex items-start gap-3">
          <input type="checkbox" className="mt-1" {...register("isManagerApprover")} />
          <span className="text-body text-brand-text">
            <span className="block font-semibold">Is Manager an Approver?</span>
            If checked, the employee&apos;s direct manager is always the first approver.
          </span>
        </label>
        <label className="flex items-start gap-3">
          <input type="checkbox" className="mt-1" {...register("isSequential")} />
          <span className="text-body text-brand-text">
            <span className="block font-semibold">Approvers Sequence Matters</span>
            {isSequential
              ? "Approvals happen one at a time in the listed order."
              : "All listed approvers receive the request at the same time."}
          </span>
        </label>
      </div>

      <div className="space-y-4 rounded-card border border-brand-line p-4">
        <div className="flex items-center justify-between">
          <div>
            <h3 className="text-heading-md text-brand-text">Approvers Configuration</h3>
            <p className="text-body text-brand-muted">
              Required approvers can immediately approve or reject the request.
            </p>
          </div>
          <Button
            type="button"
            variant="secondary"
            onClick={() =>
              append({
                approverId: "",
                sequence: fields.length + 1,
                isRequired: false
              })
            }
          >
            <Plus className="mr-2 h-4 w-4" />
            Add Approver
          </Button>
        </div>

        <div className="space-y-3">
          {fields.map((field, index) => (
            <div key={field.id} className="grid gap-3 rounded-card border border-brand-line bg-brand-rowAlt p-4 md:grid-cols-[1fr_auto_auto_auto] md:items-start">
              <Select
                label={`Approver ${index + 1}`}
                value={watch(`approvers.${index}.approverId`)}
                onChange={(value) =>
                  setValue(`approvers.${index}.approverId`, value, { shouldValidate: true })
                }
                options={approverOptions}
                error={errors.approvers?.[index]?.approverId?.message}
                onCreateAction={onRequestCreateApprover}
                createActionLabel="Create new approver"
              />
              <label className="flex items-center gap-2 pt-8 text-body text-brand-text">
                <input
                  type="checkbox"
                  checked={watch(`approvers.${index}.isRequired`)}
                  onChange={(event) =>
                    setValue(`approvers.${index}.isRequired`, event.target.checked)
                  }
                />
                Required
              </label>
              <div className="flex gap-2 pt-7">
                <Button
                  type="button"
                  variant="secondary"
                  onClick={() => move(index, Math.max(index - 1, 0))}
                  disabled={index === 0}
                >
                  <ArrowUp className="h-4 w-4" />
                </Button>
                <Button
                  type="button"
                  variant="secondary"
                  onClick={() => move(index, Math.min(index + 1, fields.length - 1))}
                  disabled={index === fields.length - 1}
                >
                  <ArrowDown className="h-4 w-4" />
                </Button>
              </div>
              <div className="pt-7">
                <Button
                  type="button"
                  variant="danger"
                  onClick={() => remove(index)}
                  disabled={fields.length === 1}
                >
                  <Trash2 className="h-4 w-4" />
                </Button>
              </div>
            </div>
          ))}
        </div>
      </div>

      <Input
        label="Minimum Approval Percentage"
        type="number"
        min="0"
        max="100"
        placeholder="Optional"
        error={errors.minimumApprovalPercentage?.message}
        {...register("minimumApprovalPercentage", {
          valueAsNumber: true
        })}
      />

      <div className="rounded-card border border-brand-line bg-brand-rowAlt p-4">
        <p className="text-caption uppercase tracking-[0.16em] text-brand-muted">
          Rule Logic Summary
        </p>
        <p className="mt-2 text-body text-brand-text">{summary}</p>
      </div>

      <div className="flex justify-end">
        <Button type="submit" loading={isSubmitting}>
          {rule ? "Update Rule" : "Save Rule"}
        </Button>
      </div>
    </form>
  );
}
