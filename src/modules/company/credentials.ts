import { createHmac } from "node:crypto";
import { DEMO_CHANNEL_API_KEY, DEMO_PASSWORD, SAMPLE_COMPANY } from "@/db/seed-data";
import { env } from "@/lib/env";

/**
 * Credentials of demo companies. They are derived from the server secret rather than stored,
 * so an administrator can look them up and role switching can sign in without a password prompt.
 * Never used for companies that are not marked as demo.
 */
const derive = (purpose: string, slug: string) =>
  createHmac("sha256", env.BETTER_AUTH_SECRET).update(`${purpose}:${slug}`).digest("base64url");

export const demoPassword = (slug: string) =>
  slug === SAMPLE_COMPANY.slug ? DEMO_PASSWORD : derive("password", slug).slice(0, 16);

export const demoApiKey = (slug: string) =>
  slug === SAMPLE_COMPANY.slug ? DEMO_CHANNEL_API_KEY : `amz-${derive("api-key", slug).slice(0, 32)}`;
