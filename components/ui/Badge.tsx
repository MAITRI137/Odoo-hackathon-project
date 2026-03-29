"use client";

import { cn } from "@/lib/utils";

type BadgeProps = {
  children: React.ReactNode;
  tone?: "gray" | "blue" | "green" | "red" | "purple";
  className?: string;
};

const toneClasses: Record<NonNullable<BadgeProps["tone"]>, string> = {
  gray: "border border-slate-200 bg-white/80 text-slate-700",
  blue: "border border-sky-200 bg-sky-50/90 text-sky-700",
  green: "border border-emerald-200 bg-emerald-50/90 text-emerald-700",
  red: "border border-red-200 bg-red-50/90 text-red-700",
  purple: "border border-brand-primary/20 bg-brand-rowHover/80 text-brand-primary"
};

export function Badge({ children, tone = "gray", className }: BadgeProps) {
  return (
    <span
      className={cn(
        "inline-flex items-center rounded-full px-2.5 py-1 text-caption font-semibold shadow-[inset_0_1px_0_rgba(255,255,255,0.55)]",
        toneClasses[tone],
        className
      )}
    >
      {children}
    </span>
  );
}
