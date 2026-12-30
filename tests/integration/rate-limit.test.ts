import { eq, sql } from "drizzle-orm";
import { expect, it } from "vitest";
import { db } from "@/db";
import { requestLimits } from "@/db/schema";
import { clearLimit, withinLimit, type Limit } from "@/lib/rate-limit";

const limit: Limit = { name: "test", max: 3, windowMinutes: 5 };

it("allows up to the maximum, also for simultaneous attempts", async () => {
  const results = await Promise.all(Array.from({ length: 6 }, () => withinLimit(limit, "a")));
  expect(results.filter(Boolean)).toHaveLength(3);
  expect(await withinLimit(limit, "b")).toBe(true);
});

it("starts again after the window, or when cleared", async () => {
  await db.update(requestLimits).set({ expiresAt: sql`now() - interval '1 second'` });
  expect(await withinLimit(limit, "a")).toBe(true);
  for (let i = 0; i < 5; i++) await withinLimit(limit, "a");
  expect(await withinLimit(limit, "a")).toBe(false);
  await clearLimit(limit, "a");
  expect(await withinLimit(limit, "a")).toBe(true);
});

it("stores no plain subjects", async () => {
  await withinLimit(limit, "203.0.113.7");
  expect(await db.$count(requestLimits, eq(requestLimits.key, "test:203.0.113.7"))).toBe(0);
});
