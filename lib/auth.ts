import NextAuth, { type DefaultSession } from "next-auth";
import Credentials from "next-auth/providers/credentials";
import bcrypt from "bcryptjs";

import { db } from "@/lib/db";
import { loginSchema } from "@/lib/validators";
import { authConfig } from "@/lib/auth.config";

type AuthUser = {
  id: string;
  name: string;
  email: string;
  role: "ADMIN" | "MANAGER" | "EMPLOYEE";
  companyId: string;
  companyName: string;
  companyCurrency: string;
  companyCountry: string;
  companyCurrencySymbol: string;
};

export const { handlers, auth, signIn, signOut } = NextAuth({
  ...authConfig,
  providers: [
    Credentials({
      credentials: {
        email: { label: "Email", type: "email" },
        password: { label: "Password", type: "password" }
      },
      async authorize(credentials) {
        const parsed = loginSchema.safeParse(credentials);

        if (!parsed.success) {
          return null;
        }

        const user = await db.user.findUnique({
          where: { email: parsed.data.email.toLowerCase() },
          include: {
            company: true
          }
        });

        if (!user) {
          return null;
        }

        const passwordMatches = await bcrypt.compare(parsed.data.password, user.passwordHash);
        if (!passwordMatches) {
          return null;
        }

        return {
          id: user.id,
          name: user.name,
          email: user.email,
          role: user.role,
          companyId: user.companyId,
          companyName: user.company.name,
          companyCurrency: user.company.currency,
          companyCountry: user.company.country,
          companyCurrencySymbol: user.company.currencySymbol
        } satisfies AuthUser;
      }
    })
  ],
  callbacks: {
    async jwt({ token, user }) {
      if (user) {
        const typedUser = user as AuthUser;
        token.userId = typedUser.id;
        token.role = typedUser.role;
        token.companyId = typedUser.companyId;
        token.companyName = typedUser.companyName;
        token.companyCurrency = typedUser.companyCurrency;
        token.companyCountry = typedUser.companyCountry;
        token.companyCurrencySymbol = typedUser.companyCurrencySymbol;
      }

      return token;
    },
    async session({ session, token }) {
      if (session.user) {
        session.user.id = String(token.userId);
        session.user.role = token.role as AuthUser["role"];
        session.user.companyId = String(token.companyId);
        session.user.companyName = String(token.companyName);
        session.user.companyCurrency = String(token.companyCurrency);
        session.user.companyCountry = String(token.companyCountry);
        session.user.companyCurrencySymbol = String(token.companyCurrencySymbol);
      }

      return session;
    }
  }
});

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
