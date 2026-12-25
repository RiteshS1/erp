import { bigserial, integer, jsonb, pgTable, primaryKey, text, timestamp, index } from "drizzle-orm/pg-core";
import { user } from "./auth";

/**
 * Document numbering: SO-2026-000123, PO-2026-000045 ...
 *
 * Auditors and GST law expect sequential, gap-free invoice numbers. A Postgres
 * SEQUENCE is NOT gap-free (a rolled-back transaction burns a number), so we keep
 * a counter row per (docType, year) and increment it inside the same transaction
 * as the document insert, under a row lock.
 */
export const documentSequences = pgTable(
  "document_sequences",
  {
    docType: text().notNull(),
    year: integer().notNull(),
    nextValue: integer().notNull().default(1),
  },
  (t) => [primaryKey({ columns: [t.docType, t.year] })],
);

/**
 * Append-only audit trail: who did what, when. In an ERP "who approved this
 * ₹4 lakh purchase order?" must always have an answer.
 */
export const auditLogs = pgTable(
  "audit_logs",
  {
    id: bigserial({ mode: "number" }).primaryKey(),
    actorId: text().references(() => user.id),
    action: text().notNull(), // e.g. "sales_order.confirm"
    entityType: text().notNull(),
    entityId: text().notNull(),
    data: jsonb(),
    createdAt: timestamp({ withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [index().on(t.entityType, t.entityId), index().on(t.createdAt)],
);
