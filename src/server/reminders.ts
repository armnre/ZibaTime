import { and, eq, gte, isNull, lt } from "drizzle-orm";

import { db } from "@/db";
import { appointments, salons, services } from "@/db/schema";
import { notifyUser } from "@/server/notifications";
import { formatJalali, toFa } from "@/lib/utils";

/** Reminder lead time (hours before the appointment). */
export const REMINDER_HOURS = Number(process.env.REMINDER_HOURS ?? 3);

/**
 * Sends one reminder per confirmed appointment starting within the next
 * `REMINDER_HOURS`. Safe to call every few minutes (idempotent via reminderSentAt).
 */
export async function sendAppointmentReminders() {
  const now = new Date();
  const horizon = new Date(now.getTime() + REMINDER_HOURS * 3_600_000);

  const due = await db
    .select({
      id: appointments.id,
      customerId: appointments.customerId,
      startsAt: appointments.startsAt,
      salonName: salons.name,
      salonAddress: salons.address,
      serviceName: services.name,
    })
    .from(appointments)
    .innerJoin(salons, eq(appointments.salonId, salons.id))
    .leftJoin(services, eq(appointments.serviceId, services.id))
    .where(
      and(
        eq(appointments.status, "confirmed"),
        isNull(appointments.reminderSentAt),
        gte(appointments.startsAt, now),
        lt(appointments.startsAt, horizon),
      ),
    );

  let sent = 0;
  for (const item of due) {
    // claim first so concurrent cron hits never double-send
    const claimed = await db
      .update(appointments)
      .set({ reminderSentAt: new Date() })
      .where(and(eq(appointments.id, item.id), isNull(appointments.reminderSentAt)))
      .returning({ id: appointments.id });
    if (claimed.length === 0 || !item.customerId) continue;

    const time = `${String(item.startsAt.getHours()).padStart(2, "0")}:${String(
      item.startsAt.getMinutes(),
    ).padStart(2, "0")}`;

    await notifyUser(item.customerId, "booking_reminder", {
      title: `یادآوری نوبت ${item.salonName}`,
      body: `${item.serviceName ?? "نوبت شما"} — ${formatJalali(item.startsAt)} ساعت ${toFa(time)}\n${item.salonAddress}`,
      href: `/booking/${item.id}/confirmation`,
      sms: true,
    });
    sent += 1;
  }

  return { scanned: due.length, sent };
}
