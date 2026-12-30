import {
  bigserial,
  integer,
  jsonb,
  pgTable,
  primaryKey,
  text,
  timestamp,
  index,
  uuid,
} from "drizzle-orm/pg-core";
import { user } from "./auth";
import { companies } from "./company";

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
    companyId: uuid()
      .notNull()
      .references(() => companies.id),
    docType: text().notNull(),
    year: integer().notNull(),
    nextValue: integer().notNull().default(1),
  },
  (t) => [primaryKey({ columns: [t.companyId, t.docType, t.year] })],
);

/** Counters for rate-limited public actions; see src/lib/rate-limit.ts. */
export const requestLimits = pgTable("request_limits", {
  key: text().primaryKey(),
  count: integer().notNull(),
  expiresAt: timestamp({ withTimezone: true }).notNull(),
});

/** Append-only audit trail of state-changing actions: actor, action, entity and time. */
export const auditLogs = pgTable(
  "audit_logs",
  {
    id: bigserial({ mode: "number" }).primaryKey(),
    companyId: uuid()
      .notNull()
      .references(() => companies.id),
    actorId: text().references(() => user.id),
    action: text().notNull(),
    entityType: text().notNull(),
    entityId: text().notNull(),
    data: jsonb(),
    createdAt: timestamp({ withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [index().on(t.entityType, t.entityId), index().on(t.companyId, t.id)],
);
