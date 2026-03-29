"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import useSWR from "swr";
import { Bell, CheckCheck } from "lucide-react";

import type { NotificationItem } from "@/types";
import { SWR_REFRESH_MS } from "@/lib/constants";
import { cn, formatDateTimeLabel } from "@/lib/utils";

type NotificationsResponse = {
  notifications: NotificationItem[];
  unreadCount: number;
};

export function NotificationsBell() {
  const router = useRouter();
  const rootRef = useRef<HTMLDivElement | null>(null);
  const [open, setOpen] = useState(false);
  const { data, mutate } = useSWR<NotificationsResponse>("/api/notifications", {
    refreshInterval: SWR_REFRESH_MS
  });

  useEffect(() => {
    const handleClick = (event: MouseEvent) => {
      if (!rootRef.current?.contains(event.target as Node)) {
        setOpen(false);
      }
    };

    document.addEventListener("mousedown", handleClick);
    return () => document.removeEventListener("mousedown", handleClick);
  }, []);

  const notifications = data?.notifications ?? [];
  const unreadCount = data?.unreadCount ?? 0;

  const handleOpenNotification = async (notification: NotificationItem) => {
    if (!notification.isRead) {
      await fetch(`/api/notifications/${notification.id}`, {
        method: "PATCH"
      });
      await mutate();
    }

    setOpen(false);
    if (notification.link) {
      router.push(notification.link);
      router.refresh();
    }
  };

  return (
    <div ref={rootRef} className="relative">
      <button
        type="button"
        onClick={() => setOpen((current) => !current)}
        className="relative inline-flex h-11 w-11 items-center justify-center rounded-full border border-white/60 bg-white/70 text-brand-text shadow-glass transition hover:-translate-y-0.5 hover:bg-white"
        aria-label="Open notifications"
      >
        <Bell className="h-4 w-4" />
        {unreadCount > 0 ? (
          <span className="absolute -right-1 -top-1 inline-flex min-w-[20px] items-center justify-center rounded-full bg-brand-accent px-1.5 py-0.5 text-[11px] font-semibold text-white">
            {unreadCount > 9 ? "9+" : unreadCount}
          </span>
        ) : null}
      </button>

      {open ? (
        <div className="glass-panel absolute right-0 top-[calc(100%+12px)] z-50 w-[min(92vw,380px)] rounded-[18px]">
          <div className="flex items-center justify-between border-b border-brand-line/70 px-4 py-3">
            <div>
              <p className="text-body font-semibold text-brand-text">Notifications</p>
              <p className="text-caption text-brand-muted">
                {unreadCount} unread update{unreadCount === 1 ? "" : "s"}
              </p>
            </div>
            <button
              type="button"
              onClick={async () => {
                await fetch("/api/notifications/read-all", {
                  method: "PATCH"
                });
                await mutate();
              }}
              className="inline-flex items-center gap-2 rounded-full px-2.5 py-1 text-caption font-semibold text-brand-accent transition hover:bg-brand-rowHover/70"
            >
              <CheckCheck className="h-3.5 w-3.5" />
              Mark all read
            </button>
          </div>

          <div className="max-h-[420px] overflow-y-auto p-2">
            {notifications.length ? (
              notifications.map((notification) => (
                <button
                  key={notification.id}
                  type="button"
                  onClick={() => void handleOpenNotification(notification)}
                    className={cn(
                      "mb-2 flex w-full flex-col items-start rounded-[14px] border px-3 py-3 text-left transition last:mb-0",
                      notification.isRead
                      ? "border-transparent bg-white/50 hover:bg-white/70"
                      : "border-brand-accent/20 bg-brand-rowHover/60 hover:bg-brand-rowHover/80"
                  )}
                >
                  <div className="flex w-full items-start justify-between gap-3">
                    <p className="text-body font-semibold text-brand-text">{notification.title}</p>
                    {!notification.isRead ? (
                      <span className="mt-1 h-2.5 w-2.5 rounded-full bg-brand-accent" />
                    ) : null}
                  </div>
                  <p className="mt-1 text-body text-brand-muted">{notification.message}</p>
                  <p className="mt-2 text-caption text-brand-muted">
                    {formatDateTimeLabel(notification.createdAt)}
                  </p>
                </button>
              ))
            ) : (
              <div className="rounded-[14px] bg-white/60 px-4 py-6 text-center text-body text-brand-muted">
                No notifications yet.
              </div>
            )}
          </div>
        </div>
      ) : null}
    </div>
  );
}
