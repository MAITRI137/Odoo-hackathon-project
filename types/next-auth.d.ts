import type { DefaultSession } from "next-auth";

declare module "next-auth" {
  interface Session {
    user: DefaultSession["user"] & {
      id: string;
      role: "ADMIN" | "MANAGER" | "EMPLOYEE";
      companyId: string;
      companyName: string;
      companyCurrency: string;
      companyCountry: string;
      companyCurrencySymbol: string;
    };
  }
}

declare module "next-auth/jwt" {
  interface JWT {
    userId: string;
    role: "ADMIN" | "MANAGER" | "EMPLOYEE";
    companyId: string;
    companyName: string;
    companyCurrency: string;
    companyCountry: string;
    companyCurrencySymbol: string;
  }
}
