import type { DbOrTx } from "@/db";
import { auditLogs } from "@/db/schema";

export async function audit(
  tx: DbOrTx,
  entry: { actorId: string | null; action: string; entityType: string; entityId: string; data?: unknown },
) {
  await tx.insert(auditLogs).values({ ...entry, data: entry.data ?? null });
}
