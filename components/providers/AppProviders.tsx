"use client";

import { SWRConfig } from "swr";
import type { Session } from "next-auth";

import { ToastProvider } from "@/components/ui/Toast";
import { SessionContextProvider } from "@/components/providers/SessionContextProvider";

async function fetcher<T>(url: string): Promise<T> {
  const response = await fetch(url, {
    credentials: "include"
  });

  const data = (await response.json()) as T & { message?: string };

  if (!response.ok) {
    throw new Error(data.message ?? "Request failed");
  }

  return data;
}

export function AppProviders({
  children,
  session
}: {
  children: React.ReactNode;
  session: Session | null;
}) {
  return (
    <SessionContextProvider session={session}>
      <SWRConfig
        value={{
          fetcher
        }}
      >
        <ToastProvider>{children}</ToastProvider>
      </SWRConfig>
    </SessionContextProvider>
  );
}
