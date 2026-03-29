"use client";

import { useMemo, useState } from "react";
import { ArrowDownUp } from "lucide-react";

import { cn } from "@/lib/utils";

export type TableColumn<T> = {
  key: keyof T | string;
  header: string;
  sortable?: boolean;
  className?: string;
  render?: (row: T) => React.ReactNode;
  sortAccessor?: (row: T) => string | number;
};

type TableProps<T> = {
  data: T[];
  columns: Array<TableColumn<T>>;
  rowKey: (row: T) => string;
  onRowClick?: (row: T) => void;
  emptyState?: React.ReactNode;
};

export function Table<T>({
  data,
  columns,
  rowKey,
  onRowClick,
  emptyState
}: TableProps<T>) {
  const [sortKey, setSortKey] = useState<string | null>(null);
  const [sortDirection, setSortDirection] = useState<"asc" | "desc">("asc");

  const sortedData = useMemo(() => {
    if (!sortKey) {
      return data;
    }

    const column = columns.find((item) => item.key === sortKey);
    if (!column) {
      return data;
    }

    return [...data].sort((left, right) => {
      const leftValue = column.sortAccessor
        ? column.sortAccessor(left)
        : String(left[sortKey as keyof T] ?? "");
      const rightValue = column.sortAccessor
        ? column.sortAccessor(right)
        : String(right[sortKey as keyof T] ?? "");

      if (leftValue < rightValue) {
        return sortDirection === "asc" ? -1 : 1;
      }
      if (leftValue > rightValue) {
        return sortDirection === "asc" ? 1 : -1;
      }
      return 0;
    });
  }, [columns, data, sortDirection, sortKey]);

  return (
    <div className="table-shell animate-slideUpFade overflow-x-auto rounded-[18px]">
      <table className="min-w-full border-collapse">
        <thead>
          <tr className="bg-brand-primary text-left text-white">
            {columns.map((column) => (
              <th
                key={String(column.key)}
                className={cn("px-4 py-3.5 text-body font-semibold", column.className)}
              >
                {column.sortable ? (
                  <button
                    type="button"
                    onClick={() => {
                      if (sortKey === column.key) {
                        setSortDirection((current) => (current === "asc" ? "desc" : "asc"));
                      } else {
                        setSortKey(String(column.key));
                        setSortDirection("asc");
                      }
                    }}
                    className="inline-flex items-center gap-2"
                  >
                    {column.header}
                    <ArrowDownUp className="h-3.5 w-3.5" />
                  </button>
                ) : (
                  column.header
                )}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {sortedData.map((row, index) => (
            <tr
              key={rowKey(row)}
              onClick={() => onRowClick?.(row)}
              className={cn(
                index % 2 === 0 ? "bg-white/80" : "bg-brand-rowAlt/70",
                onRowClick ? "cursor-pointer transition hover:bg-brand-rowHover/80" : undefined
              )}
            >
              {columns.map((column) => (
                <td
                  key={String(column.key)}
                  className={cn(
                    "px-4 py-3.5 align-top text-body text-brand-text",
                    column.className
                  )}
                >
                  {column.render ? column.render(row) : String(row[column.key as keyof T] ?? "")}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
      {!sortedData.length ? (
        <div className="px-6 py-10 text-center text-body text-brand-muted">
          {emptyState ?? "No records found."}
        </div>
      ) : null}
    </div>
  );
}
