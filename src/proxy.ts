import { getSessionCookie } from "better-auth/cookies";
import { NextResponse, type NextRequest } from "next/server";

/**
 * OPTIMISTIC check only: "is there a session cookie at all?" — cheap, no DB.
 * It keeps logged-out users away from app pages. The REAL check (is the session
 * valid, does the role allow this?) happens in every page and server action via
 * src/server/session.ts. Never rely on proxy alone for authorization.
 */
export function proxy(request: NextRequest) {
  if (!getSessionCookie(request)) {
    const url = new URL("/login", request.url);
    return NextResponse.redirect(url);
  }
  return NextResponse.next();
}

export const config = {
  matcher: ["/((?!login|api|_next/static|_next/image|favicon.ico|forbidden).*)"],
};
