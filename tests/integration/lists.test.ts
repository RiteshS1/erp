import { eq } from "drizzle-orm";
import { beforeAll, describe, expect, it } from "vitest";
import { db } from "@/db";
import { auditLogs, stockMovements } from "@/db/schema";
import type { UserActor } from "@/modules/core/actor";
import { getStockOnHand, listMovements } from "@/modules/inventory/queries";
import { getActor } from "./helpers";

let admin: UserActor;
beforeAll(async () => {
  admin = await getActor("admin@aurora.test");
});

/** Reads the message of the database error behind a failed query. */
const reason = (query: PromiseLike<unknown>) =>
  Promise.resolve(query).then(
    () => "accepted",
    (e: Error) => String((e.cause as Error | undefined)?.message ?? e.message),
  );

describe("append-only tables", () => {
  it("rejects edits and deletions of the stock ledger and the audit log", async () => {
    const [movement] = await db.select().from(stockMovements).limit(1);
    const [entry] = await db.select().from(auditLogs).limit(1);
    const m = eq(stockMovements.id, movement.id);
    const a = eq(auditLogs.id, entry.id);
    expect(await reason(db.update(stockMovements).set({ createdAt: new Date() }).where(m))).toMatch(
      /append-only/,
    );
    expect(await reason(db.delete(stockMovements).where(m))).toMatch(/append-only/);
    expect(await reason(db.update(auditLogs).set({ action: "x" }).where(a))).toMatch(/append-only/);
    expect(await reason(db.delete(auditLogs).where(a))).toMatch(/append-only/);
  });
});

describe("paged lists", () => {
  it("keeps the total value of the whole list on every page", async () => {
    const all = await getStockOnHand(admin.companyId, { page: 1, pageSize: 1000 });
    const first = await getStockOnHand(admin.companyId, { page: 1, pageSize: 5 });
    expect(first.rows).toHaveLength(5);
    expect(first.total).toBe(all.rows.length);
    expect(first.totalValue).toBe(all.rows.reduce((sum, r) => sum + r.value, 0));
  });

  it("returns every row once and falls back to the first page past the end", async () => {
    const { total } = await listMovements(admin.companyId, { page: 1, pageSize: 25 });
    const seen = new Set<unknown>();
    for (let page = 1; page <= Math.ceil(total / 100); page++)
      for (const r of (await listMovements(admin.companyId, { page, pageSize: 100 })).rows) seen.add(r.id);
    expect(seen.size).toBe(total);
    expect((await listMovements(admin.companyId, { page: 9999, pageSize: 25 })).page).toBe(1);
  });
});
