"use client";

import { forwardRef } from "react";

import { cn } from "@/lib/utils";

type InputProps = React.InputHTMLAttributes<HTMLInputElement> & {
  label?: string;
  error?: string;
  hint?: string;
};

export const Input = forwardRef<HTMLInputElement, InputProps>(
  ({ className, label, error, hint, ...props }, ref) => {
    return (
      <label className="flex w-full flex-col gap-1.5 text-body">
        {label ? <span className="text-[13px] font-semibold text-brand-text">{label}</span> : null}
        <input
          ref={ref}
          className={cn(
            "h-11 rounded-control border bg-white/80 px-3 text-body text-brand-text shadow-[inset_0_1px_0_rgba(255,255,255,0.65)] outline-none transition placeholder:text-brand-muted focus:border-brand-primary/40 focus:ring-2 focus:ring-brand-primary/20",
            error ? "border-brand-error" : "border-brand-line",
            className
          )}
          {...props}
        />
        {error ? (
          <span className="text-caption text-brand-error">{error}</span>
        ) : hint ? (
          <span className="text-caption text-brand-muted">{hint}</span>
        ) : null}
      </label>
    );
  }
);

Input.displayName = "Input";
