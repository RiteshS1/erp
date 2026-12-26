import type { DbOrTx } from "@/db";
import { auditLogs } from "@/db/schema";

/**
 * Record who did what. Called with the same `tx` as the change itself, so there is never
 * a change without its entry, or an entry for a change that was rolled back.
 */
export async function audit(
  tx: DbOrTx,
  entry: { actorId: string | null; action: string; entityType: string; entityId: string; data?: unknown },
) {
  await tx.insert(auditLogs).values({ ...entry, data: entry.data ?? null });
}
