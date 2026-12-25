import { z } from "zod";

/**
 * Validate environment variables once, at startup.
 *
 * WHY: a missing DATABASE_URL should crash loudly at boot with a clear message,
 * not surface later as "cannot read property of undefined" inside a request
 * handler at 2am. This is called "fail fast".
 */
const schema = z.object({
  DATABASE_URL: z.url(),
  BETTER_AUTH_SECRET: z.string().min(32, "BETTER_AUTH_SECRET must be at least 32 chars"),
  BETTER_AUTH_URL: z.url().optional(),
  NODE_ENV: z.enum(["development", "test", "production"]).default("development"),
});

const parsed = schema.safeParse(process.env);

if (!parsed.success) {
  console.error("❌ Invalid environment variables:", z.treeifyError(parsed.error));
  throw new Error("Invalid environment variables — see .env.example");
}

export const env = parsed.data;
