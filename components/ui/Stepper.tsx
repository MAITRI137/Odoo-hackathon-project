import { cn } from "@/lib/utils";

type Step = {
  label: string;
  state: "complete" | "current" | "upcoming" | "rejected";
};

type StepperProps = {
  steps: Step[];
};

export function Stepper({ steps }: StepperProps) {
  return (
    <div className="flex flex-wrap items-center gap-3">
      {steps.map((step, index) => (
        <div key={step.label} className="flex items-center gap-3">
          <div className="flex items-center gap-2">
            <span
              className={cn(
                "flex h-8 w-8 items-center justify-center rounded-full border text-caption font-semibold shadow-[inset_0_1px_0_rgba(255,255,255,0.5)]",
                step.state === "complete" && "border-brand-primary/20 bg-brand-primary text-white",
                step.state === "current" && "border-brand-accent/20 bg-brand-accent text-white",
                step.state === "rejected" && "border-brand-error/20 bg-brand-error text-white",
                step.state === "upcoming" && "border-slate-300 bg-white/80 text-slate-600"
              )}
            >
              {index + 1}
            </span>
            <span className="text-body font-medium text-brand-text">{step.label}</span>
          </div>
          {index < steps.length - 1 ? (
            <span className="h-px w-12 bg-gradient-to-r from-brand-primary/50 to-brand-accent/40" />
          ) : null}
        </div>
      ))}
    </div>
  );
}
