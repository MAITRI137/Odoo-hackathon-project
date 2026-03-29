"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

import type { SessionUser } from "@/types";
import { cn } from "@/lib/utils";
import { getNavItems } from "@/components/layout/Sidebar";

type MobileNavProps = {
  user: SessionUser;
};

export function MobileNav({ user }: MobileNavProps) {
  const pathname = usePathname();
  const items = getNavItems(user.role).slice(0, 4);

  return (
    <nav className="fixed bottom-4 left-1/2 z-40 w-[min(calc(100%-24px),720px)] -translate-x-1/2 md:hidden">
      <div className="glass-panel grid grid-cols-4 rounded-[22px] px-2 py-2">
        {items.map((item) => {
          const Icon = item.icon;
          const active = pathname === item.href || pathname.startsWith(`${item.href}/`);

          return (
            <Link
              key={item.href}
              href={item.href}
              className={cn(
                "flex min-h-[62px] flex-col items-center justify-center gap-1 rounded-[16px] px-2 py-2 text-center text-[11px] font-medium transition",
                active
                  ? "bg-brand-primary text-white shadow-glass"
                  : "text-brand-muted hover:bg-white/60 hover:text-brand-text"
              )}
            >
              <Icon className="h-4 w-4" />
              <span>{item.label}</span>
            </Link>
          );
        })}
      </div>
    </nav>
  );
}
