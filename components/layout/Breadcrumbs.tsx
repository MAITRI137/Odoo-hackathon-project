"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { ChevronRight } from "lucide-react";

import { toTitleCase } from "@/lib/utils";

export function Breadcrumbs() {
  const pathname = usePathname();
  const segments = pathname.split("/").filter(Boolean);

  return (
    <nav className="flex flex-wrap items-center gap-2 text-caption text-brand-muted">
      <Link href="/dashboard" className="hover:text-brand-primary">
        Dashboard
      </Link>
      {segments.slice(1).map((segment, index) => {
        const href = `/${segments.slice(0, index + 2).join("/")}`;
        return (
          <span key={href} className="inline-flex items-center gap-2">
            <ChevronRight className="h-3.5 w-3.5" />
            <Link href={href} className="hover:text-brand-primary">
              {toTitleCase(segment.replace(/-/g, " "))}
            </Link>
          </span>
        );
      })}
    </nav>
  );
}
