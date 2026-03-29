import type { NextAuthConfig } from "next-auth";

import { APP_ROUTES } from "@/lib/constants";

type AuthRequestLike = {
  headers: Headers;
  nextUrl: URL;
};

function getPublicOrigin(request: AuthRequestLike) {
  const forwardedProto = request.headers.get("x-forwarded-proto");
  const forwardedHost = request.headers.get("x-forwarded-host");
  const host = forwardedHost || request.headers.get("host") || request.nextUrl.host;
  const protocol = forwardedProto || request.nextUrl.protocol.replace(":", "");

  return `${protocol}://${host}`;
}

export const authConfig = {
  trustHost: true,
  providers: [],
  pages: {
    signIn: APP_ROUTES.login
  },
  session: {
    strategy: "jwt"
  },
  callbacks: {
    authorized({ auth: session, request }) {
      const { nextUrl } = request;
      const isLoggedIn = Boolean(session?.user);
      const isAuthRoute =
        nextUrl.pathname.startsWith(APP_ROUTES.login) ||
        nextUrl.pathname.startsWith(APP_ROUTES.signup) ||
        nextUrl.pathname.startsWith(APP_ROUTES.forgotPassword);
      const isPublicAsset =
        nextUrl.pathname.startsWith("/api/auth") ||
        nextUrl.pathname.startsWith("/_next") ||
        nextUrl.pathname.startsWith("/favicon") ||
        nextUrl.pathname.startsWith("/uploads");

      if (isPublicAsset) {
        return true;
      }

      if (isAuthRoute && isLoggedIn) {
        return Response.redirect(new URL(APP_ROUTES.dashboard, getPublicOrigin(request)));
      }

      if (!isAuthRoute && !isLoggedIn) {
        const loginUrl = new URL(APP_ROUTES.login, getPublicOrigin(request));
        const callbackUrl = new URL(
          `${nextUrl.pathname}${nextUrl.search}`,
          getPublicOrigin(request)
        );

        loginUrl.searchParams.set("callbackUrl", callbackUrl.toString());
        return Response.redirect(loginUrl);
      }

      return true;
    }
  }
} satisfies NextAuthConfig;
