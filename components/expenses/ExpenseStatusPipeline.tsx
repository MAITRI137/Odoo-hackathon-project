import type { ExpenseStatus } from "@/types";
import { Stepper } from "@/components/ui/Stepper";

export function ExpenseStatusPipeline({ status }: { status: ExpenseStatus }) {
  const steps: Array<{
    label: string;
    state: "complete" | "current" | "upcoming" | "rejected";
  }> =
    status === "REJECTED"
      ? [
          { label: "Draft", state: "complete" as const },
          { label: "Submitted", state: "complete" as const },
          { label: "Rejected", state: "rejected" as const }
        ]
      : [
          { label: "Draft", state: status === "DRAFT" ? "current" : "complete" as const },
          {
            label: "Submitted",
            state:
              status === "SUBMITTED"
                ? "current"
                : status === "APPROVED"
                  ? "complete"
                  : "upcoming"
          },
          {
            label: "Approved",
            state: status === "APPROVED" ? "current" : "upcoming"
          }
        ];

  return <Stepper steps={steps} />;
}
