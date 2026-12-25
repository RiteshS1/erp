import "server-only";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { cache } from "react";
import { auth } from "@/lib/auth";
import { ForbiddenError } from "@/lib/errors";
import { can, type Permission, type Role } from "@/lib/rbac";

/**
 * Data Access Layer for identity. Every page AND every server action calls one
 * of these. Server actions are public POST endpoints — hiding a button in the UI
 * is NOT security; the check here is.
 *
 * React `cache` dedupes the session lookup within a single request.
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

/** For pages: redirect to login / show forbidden. */
export async function requirePagePermission(permission: Permission): Promise<CurrentUser> {
  const user = await getCurrentUser();
  if (!user) redirect("/login");
  if (!can(user.role, permission)) redirect("/forbidden");
  return user;
}

/** For server actions: throw, so the action returns a clean error result. */
export async function requireActionPermission(permission: Permission): Promise<CurrentUser> {
  const user = await getCurrentUser();
  if (!user) throw new ForbiddenError("Your session has expired. Please sign in again.");
  if (!can(user.role, permission)) throw new ForbiddenError();
  return user;
}
