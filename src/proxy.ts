import { getSessionCookie } from "better-auth/cookies";
import { NextResponse, type NextRequest } from "next/server";

/**
 * Optimistic check for the presence of a session cookie, to redirect signed-out visitors
 * early. Session validity and permissions are verified in src/server/session.ts.
 */
export function proxy(request: NextRequest) {
  if (!getSessionCookie(request)) {
    const url = new URL("/login", request.url);
    return NextResponse.redirect(url);
  }
  return NextResponse.next();
}

export const config = {
  matcher: ["/((?!$|login|setup|api|_next/static|_next/image|icon.svg|robots.txt|forbidden).*)"],
};
