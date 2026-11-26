import { and, desc, eq, gte, sql } from "drizzle-orm";

import { db } from "@/db";
import { auditLogs } from "@/db/schema";

export const AUDIT_ACTIONS = [
  "salon_status_change",
  "user_role_change",
  "user_status_change",
  "payment_status_change",
  "withdrawal_decision",
  "content_moderation",
  "coupon_moderation",
  "ticket_update",
  "booking_status_change",
] as const;

export type AuditAction = (typeof AUDIT_ACTIONS)[number];

export type AuditInput = {
  actorId?: number | null;
  actorName?: string | null;
  action: string;
  entityType: string;
  entityId?: string | number | null;
  before?: unknown;
  after?: unknown;
  ip?: string | null;
};

/**
 * Immutable audit trail for sensitive operations.
 * Never throws — a logging failure must not break the user-facing action.
 */
export async function writeAudit(input: AuditInput): Promise<void> {
  try {
    await db.insert(auditLogs).values({
      actorId: input.actorId ?? null,
      actorName: input.actorName ?? null,
      action: input.action,
      entityType: input.entityType,
      entityId: input.entityId != null ? String(input.entityId) : null,
      before: (input.before ?? null) as never,
      after: (input.after ?? null) as never,
      ip: input.ip ?? null,
    });
  } catch (error) {
    console.error("writeAudit failed", error);
  }
}

export async function listAuditLogs(options: {
  action?: string;
  actorId?: number;
  entityType?: string;
  since?: Date;
  page?: number;
  perPage?: number;
}) {
  const page = Math.max(1, options.page ?? 1);
  const perPage = Math.min(Math.max(options.perPage ?? 25, 5), 100);
  const conditions = [
    options.action ? eq(auditLogs.action, options.action) : undefined,
    options.actorId ? eq(auditLogs.actorId, options.actorId) : undefined,
    options.entityType ? eq(auditLogs.entityType, options.entityType) : undefined,
    options.since ? gte(auditLogs.createdAt, options.since) : undefined,
  ].filter(Boolean);

  const where = conditions.length ? and(...conditions) : undefined;

  const rows = await db
    .select({
      log: auditLogs,
      total: sql<number>`count(*) over()::int`,
    })
    .from(auditLogs)
    .where(where)
    .orderBy(desc(auditLogs.createdAt))
    .limit(perPage)
    .offset((page - 1) * perPage);

  return {
    items: rows.map((row) => row.log),
    total: rows[0]?.total ?? 0,
    page,
    perPage,
    pageCount: Math.max(1, Math.ceil((rows[0]?.total ?? 0) / perPage)),
  };
}
