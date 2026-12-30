import { z } from "zod";

/** Environment variables, validated at startup so that a misconfigured deployment fails immediately. */
const schema = z.object({
  DATABASE_URL: z.url(),
  BETTER_AUTH_SECRET: z.string().min(32, "BETTER_AUTH_SECRET must be at least 32 chars"),
  BETTER_AUTH_URL: z.url().optional(),
  NODE_ENV: z.enum(["development", "test", "production"]).default("development"),
});

/** On Vercel the public address is known, so it need not be configured. */
const host =
  process.env.VERCEL_ENV === "production"
    ? process.env.VERCEL_PROJECT_PRODUCTION_URL
    : process.env.VERCEL_URL;

const parsed = schema.safeParse({
  ...process.env,
  BETTER_AUTH_URL: process.env.BETTER_AUTH_URL || (host ? `https://${host}` : undefined),
});

if (!parsed.success) {
  console.error("❌ Invalid environment variables:", z.treeifyError(parsed.error));
  throw new Error("Invalid environment variables — see .env.example");
}

export const env = parsed.data;
