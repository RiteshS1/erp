import { bigserial, integer, jsonb, pgTable, primaryKey, text, timestamp, index } from "drizzle-orm/pg-core";
import { user } from "./auth";

/**
 * Document number counters (SO-2026-000123, PO-2026-000045).
 *
 * Invoice numbering must be sequential and gap-free. A PostgreSQL sequence does not
 * qualify, because a rolled-back transaction consumes its value. Each counter is a row
 * incremented under a lock, in the transaction that inserts the document.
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

/** Append-only audit trail of state-changing actions: actor, action, entity and time. */
export const auditLogs = pgTable(
  "audit_logs",
  {
    id: bigserial({ mode: "number" }).primaryKey(),
    actorId: text().references(() => user.id),
    action: text().notNull(),
    entityType: text().notNull(),
    entityId: text().notNull(),
    data: jsonb(),
    createdAt: timestamp({ withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [index().on(t.entityType, t.entityId), index().on(t.createdAt)],
);
