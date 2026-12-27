import { getSessionCookie } from "better-auth/cookies";
import { type NextRequest, NextResponse } from "next/server";
import { AUTH_MOCKING } from "@/lib/auth/mocking";
import { decidePageAccess, SIGN_IN_PATH } from "@/lib/auth/page-access";

export default function middleware(request: NextRequest): NextResponse {
  const access = decidePageAccess({
    pathname: request.nextUrl.pathname,
    hasSession: AUTH_MOCKING || getSessionCookie(request) !== null,
  });
  return access === "allow"
    ? NextResponse.next()
    : NextResponse.redirect(new URL(SIGN_IN_PATH, request.url));
}

export const config = {
  matcher: [
    "/((?!_next|api/|[^?]*\\.(?:html?|css|js(?!on)|jpe?g|webp|png|gif|svg|ttf|woff2?|ico|csv|docx?|xlsx?|zip|webmanifest)).*)",
  ],
};
