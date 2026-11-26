import { and, desc, eq, sql } from "drizzle-orm";

import { db } from "@/db";
import { notifications, users, type Notification } from "@/db/schema";
import { sendSms } from "@/server/sms";

export type NotificationType =
  | "booking_created"
  | "booking_confirmed"
  | "booking_cancelled"
  | "booking_reminder"
  | "booking_checked_in"
  | "booking_completed"
  | "payment_failed"
  | "review_received"
  | "story_published"
  | "withdrawal"
  | "system";

/** Events important enough to also reach the customer by SMS. */
const SMS_EVENTS = new Set<NotificationType>([
  "booking_confirmed",
  "booking_reminder",
  "booking_cancelled",
]);

/**
 * Single entry point for user notifications.
 * Always persists to the `notifications` table; critical events fan out to SMS.
 */
export async function notifyUser(
  userId: number,
  type: NotificationType,
  payload: { title: string; body?: string; href?: string; sms?: boolean },
): Promise<Notification | null> {
  try {
    const [created] = await db
      .insert(notifications)
      .values({ userId, type, title: payload.title, body: payload.body, href: payload.href })
      .returning();

    const shouldSms = payload.sms ?? SMS_EVENTS.has(type);
    if (shouldSms) {
      const [user] = await db
        .select({ phone: users.phone })
        .from(users)
        .where(eq(users.id, userId))
        .limit(1);
      if (user?.phone) {
        void sendSms(
          user.phone,
          `زیبا تایم\n${payload.title}${payload.body ? `\n${payload.body}` : ""}`,
        );
      }
    }

    return created ?? null;
  } catch (error) {
    console.error("notifyUser failed", error);
    return null;
  }
}

export async function listNotifications(userId: number, limit = 20) {
  return db
    .select()
    .from(notifications)
    .where(eq(notifications.userId, userId))
    .orderBy(desc(notifications.createdAt))
    .limit(limit);
}

export async function countUnread(userId: number): Promise<number> {
  const [row] = await db
    .select({ count: sql<number>`count(*)::int` })
    .from(notifications)
    .where(and(eq(notifications.userId, userId), eq(notifications.isRead, false)));
  return row?.count ?? 0;
}

export async function markAllRead(userId: number): Promise<void> {
  await db
    .update(notifications)
    .set({ isRead: true })
    .where(and(eq(notifications.userId, userId), eq(notifications.isRead, false)));
}

export async function markRead(userId: number, id: number): Promise<void> {
  await db
    .update(notifications)
    .set({ isRead: true })
    .where(and(eq(notifications.userId, userId), eq(notifications.id, id)));
}
