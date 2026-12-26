import type { DbOrTx } from "@/db";
import { auditLogs } from "@/db/schema";
import type { Actor } from "./actor";

/**
 * Append an audit entry. Called with the transaction of the change itself, so an entry
 * exists if and only if the change was committed.
 */
export async function audit(
  tx: DbOrTx,
  actor: Actor,
  entry: { action: string; entityType: string; entityId: string; data?: unknown },
) {
  await tx
    .insert(auditLogs)
    .values({ ...entry, companyId: actor.companyId, actorId: actor.id, data: entry.data ?? null });
}
