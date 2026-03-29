"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { Check, ChevronDown, Search } from "lucide-react";

import { cn } from "@/lib/utils";

export type SelectOption = {
  label: string;
  value: string;
  description?: string;
};

type SelectProps = {
  label?: string;
  placeholder?: string;
  options: SelectOption[];
  value?: string | null;
  onChange: (value: string) => void;
  error?: string;
  hint?: string;
  searchable?: boolean;
  disabled?: boolean;
  onCreateAction?: (query: string) => void;
  createActionLabel?: string;
};

export function Select({
  label,
  placeholder = "Select an option",
  options,
  value,
  onChange,
  error,
  hint,
  searchable = true,
  disabled,
  onCreateAction,
  createActionLabel = "Create new"
}: SelectProps) {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const rootRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const handleClick = (event: MouseEvent) => {
      if (!rootRef.current?.contains(event.target as Node)) {
        setOpen(false);
      }
    };
    document.addEventListener("mousedown", handleClick);
    return () => document.removeEventListener("mousedown", handleClick);
  }, []);

  const selected = options.find((option) => option.value === value) ?? null;
  const trimmedQuery = query.trim();
  const filteredOptions = useMemo(() => {
    if (!trimmedQuery) {
      return options;
    }

    const lowerQuery = trimmedQuery.toLowerCase();
    return options.filter((option) => {
      return (
        option.label.toLowerCase().includes(lowerQuery) ||
        option.description?.toLowerCase().includes(lowerQuery)
      );
    });
  }, [options, trimmedQuery]);

  return (
    <div ref={rootRef} className="relative flex w-full flex-col gap-1.5">
      {label ? <span className="text-[13px] font-semibold text-brand-text">{label}</span> : null}
      <button
        type="button"
        onClick={() => setOpen((current) => !current)}
        disabled={disabled}
        className={cn(
          "flex h-11 items-center justify-between rounded-control border bg-white/80 px-3 text-left text-body shadow-[inset_0_1px_0_rgba(255,255,255,0.65)] transition focus:outline-none focus:ring-2 focus:ring-brand-primary/20 disabled:cursor-not-allowed disabled:bg-slate-50",
          error ? "border-brand-error" : "border-brand-line"
        )}
      >
        <span className={cn(selected ? "text-brand-text" : "text-brand-muted")}>
          {selected?.label ?? placeholder}
        </span>
        <ChevronDown className="h-4 w-4 text-brand-muted" />
      </button>
      {error ? (
        <span className="text-caption text-brand-error">{error}</span>
      ) : hint ? (
        <span className="text-caption text-brand-muted">{hint}</span>
      ) : null}
      {open ? (
        <div className="glass-panel absolute top-full z-40 mt-2 w-full rounded-[16px]">
          {searchable ? (
            <div className="border-b border-brand-line/80 p-2">
              <div className="flex items-center gap-2 rounded-control border border-brand-line bg-white/80 px-3">
                <Search className="h-4 w-4 text-brand-muted" />
                <input
                  value={query}
                  onChange={(event) => setQuery(event.target.value)}
                  placeholder="Type to search..."
                  className="h-10 flex-1 border-none bg-transparent text-body outline-none"
                />
              </div>
            </div>
          ) : null}
          <div className="max-h-64 overflow-y-auto p-2">
            {filteredOptions.map((option) => (
              <button
                key={option.value}
                type="button"
                onClick={() => {
                  onChange(option.value);
                  setOpen(false);
                  setQuery("");
                }}
                className="flex w-full items-start justify-between rounded-control px-3 py-2 text-left transition hover:bg-brand-rowHover/90"
              >
                <span className="flex flex-col">
                  <span className="text-body text-brand-text">{option.label}</span>
                  {option.description ? (
                    <span className="text-caption text-brand-muted">{option.description}</span>
                  ) : null}
                </span>
                {selected?.value === option.value ? (
                  <Check className="mt-0.5 h-4 w-4 text-brand-accent" />
                ) : null}
              </button>
            ))}
            {!filteredOptions.length && onCreateAction && trimmedQuery.length >= 2 ? (
              <button
                type="button"
                onClick={() => {
                  onCreateAction(trimmedQuery);
                  setOpen(false);
                }}
                className="w-full rounded-control px-3 py-2 text-left text-body font-medium text-brand-accent transition hover:bg-brand-rowHover"
              >
                {createActionLabel}: &quot;{trimmedQuery}&quot;
              </button>
            ) : null}
            {!filteredOptions.length && (!onCreateAction || trimmedQuery.length < 2) ? (
              <div className="px-3 py-2 text-body text-brand-muted">No results found.</div>
            ) : null}
          </div>
        </div>
      ) : null}
    </div>
  );
}
