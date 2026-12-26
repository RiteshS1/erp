import "server-only";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { cache } from "react";
import { auth } from "@/lib/auth";
import { ForbiddenError } from "@/lib/errors";
import { can, type Permission, type Role } from "@/lib/rbac";

/**
 * Identity and authorisation for the current request. Every page and server action goes
 * through one of these functions; server actions are public endpoints, so authorisation is
 * enforced here rather than in the interface. The lookup is cached per request.
 */
export const getCurrentUser = cache(async () => {
  const session = await auth.api.getSession({ headers: await headers() });
  if (!session || session.user.isActive === false) return null;
  return {
    id: session.user.id,
    name: session.user.name,
    email: session.user.email,
    role: session.user.role as Role,
  };
});

export type CurrentUser = NonNullable<Awaited<ReturnType<typeof getCurrentUser>>>;

/** Authorise a page. Redirects when signed out or not permitted. */
export async function requirePagePermission(permission: Permission): Promise<CurrentUser> {
  const user = await getCurrentUser();
  if (!user) redirect("/login");
  if (!can(user.role, permission)) redirect("/forbidden");
  return user;
}

/** Authorise a server action. Throws, so the action returns a typed error. */
export async function requireActionPermission(permission: Permission): Promise<CurrentUser> {
  const user = await getCurrentUser();
  if (!user) throw new ForbiddenError("Your session has expired. Please sign in again.");
  if (!can(user.role, permission)) throw new ForbiddenError();
  return user;
}
