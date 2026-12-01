import type { Prisma } from "@prisma/client";

/**
 * Ghi audit_logs trong cùng transaction với thao tác nhạy cảm (database-design.md §9,
 * API contract v1.1 §7.1). Không ghi secret hay nội dung bài làm vào diff.
 */
export async function writeAudit(
  tx: Prisma.TransactionClient,
  entry: {
    orgId: string;
    actorId: string;
    action: string;
    entityType: string;
    entityId: string;
    diff?: Prisma.InputJsonValue;
  },
): Promise<void> {
  await tx.auditLog.create({ data: entry });
}
