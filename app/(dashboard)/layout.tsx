"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";

import { Header } from "@/components/layout/Header";
import { MobileNav } from "@/components/layout/MobileNav";
import { Sidebar } from "@/components/layout/Sidebar";
import { Breadcrumbs } from "@/components/layout/Breadcrumbs";
import { useAppSession } from "@/components/providers/SessionContextProvider";

export default function DashboardLayout({
  children
}: {
  children: React.ReactNode;
}) {
  const router = useRouter();
  const { user, status } = useAppSession();
  const [sidebarOpen, setSidebarOpen] = useState(false);

  useEffect(() => {
    if (status === "unauthenticated") {
      router.replace("/login");
    }
  }, [router, status]);

  if (!user || status !== "authenticated") {
    return null;
  }

  return (
    <div className="page-shell flex min-h-screen">
      <Sidebar user={user} open={sidebarOpen} onClose={() => setSidebarOpen(false)} />
      <div className="flex min-h-screen flex-1 flex-col">
        <Header user={user} onOpenMenu={() => setSidebarOpen(true)} />
        <main className="flex-1 px-4 py-6 pb-24 md:px-6 md:pb-6">
          <div className="content-shell">
            <div className="mb-6">
              <Breadcrumbs />
            </div>
            {children}
          </div>
        </main>
        <MobileNav user={user} />
      </div>
    </div>
  );
}
