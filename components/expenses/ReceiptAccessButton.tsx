"use client";

import { Paperclip } from "lucide-react";

import { buildExpenseReceiptUrl, cn } from "@/lib/utils";

type ReceiptAccessButtonProps = {
  expenseId?: string;
  receiptUrl: string | null;
  className?: string;
  emptyLabel?: string;
};

export function ReceiptAccessButton({
  expenseId,
  receiptUrl,
  className,
  emptyLabel = "No receipt"
}: ReceiptAccessButtonProps) {
  if (!receiptUrl) {
    return <span className="text-caption text-brand-muted">{emptyLabel}</span>;
  }

  const href = expenseId ? buildExpenseReceiptUrl(expenseId) : receiptUrl;

  return (
    <a
      href={href}
      target="_blank"
      rel="noreferrer"
      onClick={(event) => event.stopPropagation()}
      className={cn(
        "inline-flex h-9 items-center rounded-control border border-brand-primary/20 bg-white/70 px-3 text-body font-medium text-brand-primary shadow-glass transition hover:-translate-y-0.5 hover:bg-brand-rowHover",
        className
      )}
    >
      <Paperclip className="mr-2 h-4 w-4" />
      Open
    </a>
  );
}
