import { sql } from "drizzle-orm";
import type { DbOrTx } from "@/db";

export const DOC_PREFIX = {
  sales_order: "SO",
  purchase_order: "PO",
  goods_receipt: "GRN",
  stock_transfer: "ST",
} as const;

export type DocType = keyof typeof DOC_PREFIX;

/**
 * Next gap-free document number, e.g. "SO-2026-000042".
 *
 * The UPSERT takes a row lock on the (docType, year) counter, so concurrent
 * transactions queue up instead of getting duplicate numbers. MUST be called
 * inside the same transaction that inserts the document — if that transaction
 * rolls back, the counter increment rolls back too, so no number is skipped.
 */
export async function nextDocumentNumber(tx: DbOrTx, docType: DocType, now = new Date()): Promise<string> {
  const year = now.getUTCFullYear();
  const rows = await tx.execute<{ value: number }>(sql`
    insert into document_sequences (doc_type, year, next_value)
    values (${docType}, ${year}, 2)
    on conflict (doc_type, year)
    do update set next_value = document_sequences.next_value + 1
    returning next_value - 1 as value
  `);
  const value = Number(rows[0].value);
  return `${DOC_PREFIX[docType]}-${year}-${String(value).padStart(6, "0")}`;
}
