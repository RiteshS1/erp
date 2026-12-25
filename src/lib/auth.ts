import { betterAuth } from "better-auth";
import { drizzleAdapter } from "better-auth/adapters/drizzle";
import { nextCookies } from "better-auth/next-js";
import { db } from "@/db";
import * as schema from "@/db/schema";
import { env } from "@/lib/env";

/**
 * Authentication = WHO you are (Better Auth, sessions in Postgres).
 * Authorization  = WHAT you may do (our RBAC in src/lib/rbac.ts).
 *
 * Public sign-up is disabled: in a company ERP, accounts are provisioned by an
 * admin (or synced from the company's identity provider), never self-registered.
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
    expiresIn: 60 * 60 * 12, // a working day
    updateAge: 60 * 60,
  },
  user: {
    additionalFields: {
      role: { type: "string", input: false, required: false, defaultValue: "viewer" },
      isActive: { type: "boolean", input: false, required: false, defaultValue: true },
    },
  },
  plugins: [nextCookies()], // must be last
});
