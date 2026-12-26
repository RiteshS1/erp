import type { DbOrTx } from "@/db";
import { auditLogs } from "@/db/schema";

/**
 * Append an audit entry. Called with the transaction of the change itself, so an entry
 * exists if and only if the change was committed.
 */
export async function audit(
  tx: DbOrTx,
  entry: { actorId: string | null; action: string; entityType: string; entityId: string; data?: unknown },
) {
  await tx.insert(auditLogs).values({ ...entry, data: entry.data ?? null });
}
