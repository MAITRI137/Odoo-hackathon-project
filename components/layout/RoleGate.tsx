"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";

import type { UserRole } from "@/types";
import { useAppSession } from "@/components/providers/SessionContextProvider";

type RoleGateProps = {
  roles: UserRole[];
  children: React.ReactNode;
};

export function RoleGate({ roles, children }: RoleGateProps) {
  const router = useRouter();
  const { user, status } = useAppSession();

  useEffect(() => {
    if (status === "authenticated" && user && !roles.includes(user.role)) {
      router.replace("/dashboard");
    }
  }, [roles, router, status, user]);

  if (status !== "authenticated" || !user || !roles.includes(user.role)) {
    return null;
  }

  return <>{children}</>;
}
