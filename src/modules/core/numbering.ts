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
 * Return the next gap-free document number, e.g. "SO-2026-000042".
 *
 * The upsert locks the company's counter row, so concurrent transactions queue instead of receiving
 * duplicates. Must run in the transaction that inserts the document: a rollback then also
 * reverts the counter.
 */
export async function nextDocumentNumber(
  tx: DbOrTx,
  companyId: string,
  docType: DocType,
  now = new Date(),
): Promise<string> {
  const year = now.getUTCFullYear();
  const rows = await tx.execute<{ value: number }>(sql`
    insert into document_sequences (company_id, doc_type, year, next_value)
    values (${companyId}, ${docType}, ${year}, 2)
    on conflict (company_id, doc_type, year)
    do update set next_value = document_sequences.next_value + 1
    returning next_value - 1 as value
  `);
  const value = Number(rows[0].value);
  return `${DOC_PREFIX[docType]}-${year}-${String(value).padStart(6, "0")}`;
}
