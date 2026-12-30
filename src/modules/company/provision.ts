import { hashPassword } from "better-auth/crypto";
import type { Tx } from "@/db";
import {
  account,
  batches,
  companies,
  customers,
  products,
  salesChannels,
  stockLevels,
  stockMovements,
  suppliers,
  user,
  warehouses,
} from "@/db/schema";
import { CHANNELS, PACKS, WAREHOUSES } from "@/db/packs";
import { DEMO_USERS, demoEmail } from "@/db/seed-data";
import { INDUSTRIES, type Industry } from "@/lib/industries";
import { ROLES, type Role } from "@/lib/rbac";
import { audit } from "@/modules/core/audit";
import type { UserActor } from "@/modules/core/actor";
import { createTransfer, dispatchTransfer } from "@/modules/inventory/service";
import { hashApiKey } from "@/modules/sales/ingest";
import { demoApiKey, demoPassword } from "./credentials";
import { generateHistory } from "./history";

export type ProvisionInput = {
  slug: string;
  name: string;
  industry: Industry;
  brandColor?: string;
  /** Days of order history to generate; 0 for none. */
  historyDays: number;
};

/** Opening stock in whole cases, enough for the generated orders not to empty the shelves. */
const CASES_OF_COVER = 12;

const DAY = 86_400_000;
const isoDate = (offsetDays: number) => new Date(Date.now() + offsetDays * DAY).toISOString().slice(0, 10);

/**
 * Create a demo company from an industry template: users for every role, master data, opening
 * stock and trading history. Runs in the caller's transaction, so a company either exists
 * completely or not at all.
 */
export async function provisionCompany(tx: Tx, input: ProvisionInput) {
  const pack = PACKS[input.industry];
  const profile = INDUSTRIES[input.industry];
  const [company] = await tx
    .insert(companies)
    .values({
      slug: input.slug,
      name: input.name,
      industry: input.industry,
      brandColor: input.brandColor ?? profile.brandColor,
      approvalLimit: profile.approvalLimit,
      isDemo: true,
    })
    .returning();
  const companyId = company.id;

  const password = await hashPassword(demoPassword(company.slug));
  const members = DEMO_USERS.map((u) => ({ ...u, id: crypto.randomUUID() }));
  await tx.insert(user).values(
    members.map((m) => ({
      id: m.id,
      companyId,
      name: m.name,
      email: demoEmail(m.account, company.slug),
      role: m.role,
      emailVerified: true,
    })),
  );
  await tx.insert(account).values(
    members.map((m) => ({
      id: crypto.randomUUID(),
      accountId: m.id,
      providerId: "credential",
      userId: m.id,
      password,
    })),
  );
  const actors = Object.fromEntries(
    ROLES.map((role) => [role, { id: members.find((m) => m.role === role)!.id, companyId }]),
  ) as Record<Role, UserActor>;

  const owned = <T extends object>(rows: readonly T[]) => rows.map((r) => ({ ...r, companyId }));
  const warehouseRows = await tx.insert(warehouses).values(owned(WAREHOUSES)).returning();
  const warehouseId = Object.fromEntries(warehouseRows.map((w) => [w.code, w.id]));
  const productRows = await tx
    .insert(products)
    .values(
      owned(pack.products).map((p, i) => ({ ...p, barcode: `890${String(1_000_000_000 + i).slice(1)}` })),
    )
    .returning();
  await tx.insert(suppliers).values(owned(pack.suppliers));
  await tx.insert(customers).values(owned(pack.customers));
  await tx.insert(salesChannels).values(
    CHANNELS.map(({ warehouse, ...channel }) => ({
      ...channel,
      companyId,
      defaultWarehouseId: warehouseId[warehouse],
      apiKeyHash: channel.code === "AMZ" ? hashApiKey(demoApiKey(company.slug)) : null,
    })),
  );

  /*
   * Opening stock: two batches per product at the central warehouse, smaller quantities
   * elsewhere, and every fourth product below its reorder point in Bengaluru. Written in
   * bulk; each balance has the ledger entry that explains it.
   */
  const batchRows: (typeof batches.$inferInsert)[] = [];
  const opening: { productId: string; warehouseId: string; batchId: string; qty: number }[] = [];
  for (const [i, p] of productRows.entries()) {
    const life = p.shelfLifeDays ?? 3650;
    const older = crypto.randomUUID();
    const newer = crypto.randomUUID();
    batchRows.push(
      {
        id: older,
        productId: p.id,
        batchNo: `B${2600 + i}A`,
        mfgDate: isoDate(-Math.floor(life * 0.6)),
        expiryDate: p.shelfLifeDays ? isoDate(Math.floor(life * 0.4)) : null,
      },
      {
        id: newer,
        productId: p.id,
        batchNo: `B${2600 + i}B`,
        mfgDate: isoDate(-10),
        expiryDate: p.shelfLifeDays ? isoDate(life - 10) : null,
      },
    );
    const base = Math.max(p.reorderPoint, pack.minimumStock, p.unitsPerCase * CASES_OF_COVER);
    const plan: [warehouse: string, batchId: string, qty: number][] = [
      ["BHW-DC", older, base],
      ["BHW-DC", newer, base * 3],
      ["DEL-RDC", newer, Math.round(base * 0.8)],
      ["BLR-RDC", newer, i % 4 === 0 ? Math.round(p.reorderPoint * 0.3) : base],
      ["MUM-DS1", newer, 60 + i * 5],
      ["PUN-ST1", newer, 40 + i * 3],
    ];
    for (const [code, batchId, qty] of plan)
      if (qty > 0) opening.push({ productId: p.id, warehouseId: warehouseId[code], batchId, qty });
  }
  await tx.insert(batches).values(batchRows);
  await tx.insert(stockLevels).values(opening.map(({ qty, ...at }) => ({ ...at, onHand: qty })));
  await tx.insert(stockMovements).values(
    opening.map((row) => ({
      ...row,
      type: "receipt" as const,
      refType: "opening_balance",
      reason: "Opening balance",
      createdBy: actors.admin.id,
    })),
  );
  await audit(tx, actors.admin, {
    action: "company.create",
    entityType: "company",
    entityId: companyId,
    data: { industry: input.industry },
  });

  let orders = 0;
  let skipped = 0;
  if (input.historyDays > 0) {
    /* Dispatched before any orders are generated, so its stock is certain to be available. */
    const transfer = await createTransfer(tx, {
      fromWarehouseId: warehouseId["BHW-DC"],
      toWarehouseId: warehouseId["BLR-RDC"],
      lines: [{ productId: productRows[1].id, qty: productRows[1].unitsPerCase * 2 }],
      actor: actors.warehouse,
    });
    await dispatchTransfer(tx, transfer.id, actors.warehouse, isoDate(0));
    ({ created: orders, skipped } = await generateHistory(tx, {
      companyId,
      actors,
      pack,
      days: input.historyDays,
    }));
  }
  return { company, orders, skipped, products: productRows.length };
}
