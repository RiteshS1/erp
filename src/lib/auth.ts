import { betterAuth } from "better-auth";
import { drizzleAdapter } from "better-auth/adapters/drizzle";
import { nextCookies } from "better-auth/next-js";
import { db } from "@/db";
import * as schema from "@/db/schema";
import { env } from "@/lib/env";

/**
 * Authentication (Better Auth, database sessions). Authorisation is handled separately in
 * src/lib/rbac.ts.
 *
 * Public sign-up is disabled: accounts are provisioned, never self-registered. Sessions
 * last 12 hours. `nextCookies` must remain the last plugin.
 */
export const auth = betterAuth({
  secret: env.BETTER_AUTH_SECRET,
  baseURL: env.BETTER_AUTH_URL,
  database: drizzleAdapter(db, {
    provider: "pg",
    schema: {
      user: schema.user,
      session: schema.session,
      account: schema.account,
      verification: schema.verification,
    },
  }),
  emailAndPassword: { enabled: true, disableSignUp: true, minPasswordLength: 10 },
  session: {
    expiresIn: 60 * 60 * 12,
    updateAge: 60 * 60,
  },
  user: {
    additionalFields: {
      companyId: { type: "string", input: false, required: true },
      role: { type: "string", input: false, required: false, defaultValue: "viewer" },
      isActive: { type: "boolean", input: false, required: false, defaultValue: true },
    },
  },
  plugins: [nextCookies()],
});
