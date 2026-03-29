"use client";

import { forwardRef } from "react";

import { cn } from "@/lib/utils";

type ButtonProps = React.ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: "primary" | "secondary" | "danger" | "success" | "ghost";
  loading?: boolean;
};

const variantClasses: Record<NonNullable<ButtonProps["variant"]>, string> = {
  primary:
    "bg-brand-primary text-white shadow-glass hover:-translate-y-0.5 hover:bg-brand-primaryHover hover:shadow-floating focus-visible:ring-brand-primary",
  secondary:
    "border border-brand-primary/25 bg-white/70 text-brand-primary shadow-glass hover:-translate-y-0.5 hover:bg-brand-rowHover focus-visible:ring-brand-primary",
  danger:
    "bg-brand-error text-white shadow-glass hover:-translate-y-0.5 hover:bg-red-700 focus-visible:ring-brand-error",
  success:
    "bg-brand-accent text-white shadow-glass hover:-translate-y-0.5 hover:bg-teal-700 focus-visible:ring-brand-accent",
  ghost:
    "bg-white/50 text-brand-text hover:bg-brand-rowHover focus-visible:ring-brand-primary"
};

export const Button = forwardRef<HTMLButtonElement, ButtonProps>(
  ({ className, variant = "primary", loading, disabled, children, ...props }, ref) => {
    return (
      <button
        ref={ref}
        className={cn(
          "inline-flex h-10 items-center justify-center rounded-control px-4 py-2 text-body font-medium transition duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-60",
          variantClasses[variant],
          className
        )}
        disabled={disabled || loading}
        {...props}
      >
        {loading ? "Please wait..." : children}
      </button>
    );
  }
);

Button.displayName = "Button";
