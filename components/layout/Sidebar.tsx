"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  ClipboardList,
  FileText,
  LayoutDashboard,
  Settings2,
  UsersRound,
  WalletCards,
  ChevronRight
} from "lucide-react";

import type { SessionUser } from "@/types";
import { APP_NAME, APP_ROUTES } from "@/lib/constants";
import { cn } from "@/lib/utils";

type SidebarProps = {
  user: SessionUser;
  open: boolean;
  onClose: () => void;
};

type NavItem = {
  label: string;
  href: string;
  icon: React.ComponentType<{ className?: string }>;
};

export function getNavItems(role: SessionUser["role"]): NavItem[] {
  if (role === "ADMIN") {
    return [
      { label: "Dashboard", href: APP_ROUTES.dashboard, icon: LayoutDashboard },
      { label: "Users", href: APP_ROUTES.adminUsers, icon: UsersRound },
      { label: "Approval Rules", href: APP_ROUTES.adminApprovalRules, icon: Settings2 },
      { label: "All Expenses", href: APP_ROUTES.adminExpenses, icon: WalletCards }
    ];
  }

  if (role === "MANAGER") {
    return [
      { label: "Dashboard", href: APP_ROUTES.dashboard, icon: LayoutDashboard },
      { label: "My Approvals", href: APP_ROUTES.managerApprovals, icon: ClipboardList },
      { label: "Team Expenses", href: APP_ROUTES.managerTeamExpenses, icon: FileText }
    ];
  }

  return [
    { label: "Dashboard", href: APP_ROUTES.dashboard, icon: LayoutDashboard },
    { label: "My Expenses", href: APP_ROUTES.employeeExpenses, icon: WalletCards },
    { label: "New Expense", href: APP_ROUTES.employeeNewExpense, icon: ChevronRight }
  ];
}

export function Sidebar({ user, open, onClose }: SidebarProps) {
  const pathname = usePathname();
  const items = getNavItems(user.role);

  return (
    <>
      <aside className="hidden w-[280px] shrink-0 bg-brand-primary text-white md:block">
        <div className="flex h-full flex-col bg-[linear-gradient(180deg,#714B67_0%,#5f4058_72%,#4b3346_100%)] px-5 py-6 shadow-floating">
          <div className="mb-8 px-2">
            <p className="text-heading-lg font-bold">{APP_NAME}</p>
            <p className="mt-1 text-body text-white/70">{user.companyName}</p>
          </div>
          <nav className="space-y-2">
            {items.map((item) => {
              const active =
                pathname === item.href || pathname.startsWith(`${item.href}/`);
              const Icon = item.icon;
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={cn(
                    "flex h-11 items-center gap-3 rounded-control px-3 text-body transition duration-200",
                    active
                      ? "border-l-[3px] border-brand-accent bg-white/10 shadow-[inset_0_1px_0_rgba(255,255,255,0.12)]"
                      : "hover:bg-white/8"
                  )}
                >
                  <Icon className="h-4 w-4" />
                  <span>{item.label}</span>
                </Link>
              );
            })}
          </nav>
        </div>
      </aside>

      {open ? (
        <div className="fixed inset-0 z-40 bg-black/40 md:hidden" onClick={onClose}>
          <aside
            className="h-full w-72 bg-[linear-gradient(180deg,#714B67_0%,#5f4058_72%,#4b3346_100%)] px-4 py-6 text-white shadow-floating"
            onClick={(event) => event.stopPropagation()}
          >
            <div className="mb-8 px-2">
              <p className="text-heading-lg font-bold">{APP_NAME}</p>
              <p className="mt-1 text-body text-white/70">{user.companyName}</p>
            </div>
            <nav className="space-y-2">
              {items.map((item) => {
                const active =
                  pathname === item.href || pathname.startsWith(`${item.href}/`);
                const Icon = item.icon;
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    onClick={onClose}
                    className={cn(
                      "flex h-11 items-center gap-3 rounded-control px-3 text-body transition",
                      active
                        ? "border-l-[3px] border-brand-accent bg-white/10"
                        : "hover:bg-white/8"
                    )}
                  >
                    <Icon className="h-4 w-4" />
                    <span>{item.label}</span>
                  </Link>
                );
              })}
            </nav>
          </aside>
        </div>
      ) : null}
    </>
  );
}
