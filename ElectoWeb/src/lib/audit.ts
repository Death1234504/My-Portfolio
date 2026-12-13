import type { Prisma } from "@prisma/client";
import { prisma } from "@/lib/db";

export async function recordAudit(input: {
  actorAdminId?: string | null;
  actorEmail?: string | null;
  action: string;
  entityType: string;
  entityId: string;
  details?: Prisma.InputJsonValue;
}): Promise<void> {
  await prisma.auditLog.create({
    data: {
      actorAdminId: input.actorAdminId ?? null,
      actorEmail: input.actorEmail ?? null,
      action: input.action,
      entityType: input.entityType,
      entityId: input.entityId,
      ...(input.details ? { details: input.details } : {}),
    },
  });
}
