import type { Metadata } from "next";
import { Inter } from "next/font/google";

import { auth } from "@/lib/auth";
import { APP_NAME } from "@/lib/constants";
import { AppProviders } from "@/components/providers/AppProviders";

import "./globals.css";

const inter = Inter({
  subsets: ["latin"],
  display: "swap"
});

export const metadata: Metadata = {
  title: APP_NAME,
  description: "Enterprise reimbursement management for modern teams."
};

export default async function RootLayout({
  children
}: {
  children: React.ReactNode;
}) {
  const session = await auth();

  return (
    <html lang="en">
      <body className={inter.className}>
        <AppProviders session={session}>{children}</AppProviders>
      </body>
    </html>
  );
}
