"use client";

import Link from "next/link";
import { Menu } from "lucide-react";
import { signOut } from "next-auth/react";

import type { SessionUser } from "@/types";
import { Button } from "@/components/ui/Button";
import { Badge } from "@/components/ui/Badge";
import { NotificationsBell } from "@/components/layout/NotificationsBell";
import { APP_NAME } from "@/lib/constants";

type HeaderProps = {
  user: SessionUser;
  onOpenMenu: () => void;
};

export function Header({ user, onOpenMenu }: HeaderProps) {
  return (
    <header className="sticky top-0 z-30 border-b border-white/40 bg-white/60 backdrop-blur-xl">
      <div className="content-shell flex items-center justify-between gap-4 px-4 py-4 md:px-6">
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={onOpenMenu}
            className="rounded-control border border-white/60 bg-white/70 p-2 text-brand-text shadow-glass md:hidden"
            aria-label="Open navigation"
          >
            <Menu className="h-4 w-4" />
          </button>
          <div>
            <p className="text-caption font-semibold uppercase tracking-[0.18em] text-brand-accent">
              {APP_NAME}
            </p>
            <p className="text-body text-brand-muted">{user.companyName}</p>
          </div>
        </div>
        <div className="flex items-center gap-3">
          <NotificationsBell />
          <Link href="/profile" className="hidden text-right sm:block">
            <p className="text-body font-semibold text-brand-text">{user.name}</p>
            <p className="text-caption text-brand-muted">{user.email}</p>
          </Link>
          <Badge tone="purple">{user.role}</Badge>
          <Button
            type="button"
            variant="secondary"
            onClick={async () => {
              await signOut({ redirect: false });

              if (typeof window !== "undefined") {
                window.location.assign(`${window.location.origin}/login`);
              }
            }}
          >
            Logout
          </Button>
        </div>
      </div>
    </header>
  );
}
