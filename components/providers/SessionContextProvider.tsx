"use client";

import {
  createContext,
  useContext,
  useMemo
} from "react";
import { SessionProvider, useSession } from "next-auth/react";
import type { Session } from "next-auth";

import type { SessionUser } from "@/types";

type AppSessionContextValue = {
  user: SessionUser | null;
  status: "authenticated" | "loading" | "unauthenticated";
};

const AppSessionContext = createContext<AppSessionContextValue | undefined>(undefined);

function SessionValueProvider({ children }: { children: React.ReactNode }) {
  const { data, status } = useSession();

  const value = useMemo<AppSessionContextValue>(
    () => ({
      user: (data?.user as SessionUser | undefined) ?? null,
      status
    }),
    [data?.user, status]
  );

  return (
    <AppSessionContext.Provider value={value}>
      {children}
    </AppSessionContext.Provider>
  );
}

export function SessionContextProvider({
  children,
  session
}: {
  children: React.ReactNode;
  session: Session | null;
}) {
  return (
    <SessionProvider session={session}>
      <SessionValueProvider>{children}</SessionValueProvider>
    </SessionProvider>
  );
}

export function useAppSession() {
  const context = useContext(AppSessionContext);
  if (!context) {
    throw new Error("useAppSession must be used inside SessionContextProvider");
  }
  return context;
}
