import { randomBytes } from "node:crypto";
import { and, desc, eq, sql } from "drizzle-orm";

import { db } from "@/db";
import {
  appointments,
  payments,
  salons,
  services,
  staff,
  users,
  type Appointment,
} from "@/db/schema";
import { holdDeadline, releaseExpiredHolds } from "@/server/availability";
import { incrementCouponUsage, validateCoupon } from "@/server/coupons";
import { notifyUser } from "@/server/notifications";
import { recordEarning } from "@/server/wallet";
import { formatJalali, formatToman, toFa } from "@/lib/utils";

/** Free cancellation window before the appointment starts. */
export const FREE_CANCELLATION_HOURS = 24;

export type BookingResult =
  | { ok: true; appointment: Appointment }
  | { ok: false; error: string; code: "conflict" | "not_found" | "invalid" };

function checkinCode() {
  return `BT${randomBytes(3).toString("hex").toUpperCase()}`;
}

/**
 * Creates a booking **atomically**:
 * the conflict check and the insert run inside one transaction with a row lock,
 * on top of the unique(staff_id, starts_at) index that guards the database itself.
 */
export async function createBooking(input: {
  salonId: number;
  serviceId: number;
  staffId?: number | null;
  startsAt: Date;
  customerId: number;
  note?: string;
  couponCode?: string;
}): Promise<BookingResult> {
  await releaseExpiredHolds();

  const [service] = await db
    .select()
    .from(services)
    .where(and(eq(services.id, input.serviceId), eq(services.salonId, input.salonId)))
    .limit(1);
  if (!service) return { ok: false, error: "خدمت انتخابی یافت نشد", code: "not_found" };

  const [salon] = await db.select().from(salons).where(eq(salons.id, input.salonId)).limit(1);
  if (!salon) return { ok: false, error: "سالن یافت نشد", code: "not_found" };

  const startsAt = new Date(input.startsAt);
  if (Number.isNaN(startsAt.getTime()) || startsAt.getTime() < Date.now()) {
    return { ok: false, error: "زمان انتخابی معتبر نیست", code: "invalid" };
  }
  const endsAt = new Date(startsAt.getTime() + service.durationMinutes * 60_000);

  const candidates = await db
    .select({ id: staff.id })
    .from(staff)
    .where(
      and(
        eq(staff.salonId, input.salonId),
        eq(staff.isActive, true),
        input.staffId ? eq(staff.id, input.staffId) : undefined,
      ),
    );
  if (candidates.length === 0) {
    return { ok: false, error: "متخصصی برای این زمان در دسترس نیست", code: "not_found" };
  }

  // coupon is re-validated server-side; the client value is never trusted
  let couponId: number | null = null;
  let discountAmount = 0;
  if (input.couponCode) {
    const check = await validateCoupon({
      code: input.couponCode,
      salonId: salon.id,
      total: service.price,
      userId: input.customerId,
    });
    if (!check.ok) return { ok: false, error: check.error, code: "invalid" };
    couponId = check.coupon.id;
    discountAmount = check.discount;
  }

  const payable = service.price - discountAmount;
  const depositAmount = Math.round((payable * salon.depositPercent) / 100);

  try {
    return await db.transaction(async (tx) => {
      // serialize concurrent bookings of the same salon
      await tx.execute(sql`select pg_advisory_xact_lock(${input.salonId})`);

      for (const candidate of candidates) {
        const conflicts = await tx
          .select({ id: appointments.id })
          .from(appointments)
          .where(
            sql`${appointments.staffId} = ${candidate.id}
              and ${appointments.status} in ('pending','confirmed','checked_in')
              and (${appointments.status} <> 'pending'
                   or ${appointments.holdExpiresAt} is null
                   or ${appointments.holdExpiresAt} > now())
              and ${appointments.startsAt} < ${endsAt}
              and ${appointments.endsAt} > ${startsAt}`,
          )
          .limit(1);

        if (conflicts.length > 0) continue;

        const [created] = await tx
          .insert(appointments)
          .values({
            salonId: input.salonId,
            serviceId: service.id,
            staffId: candidate.id,
            customerId: input.customerId,
            startsAt,
            endsAt,
            status: "pending",
            paymentStatus: "unpaid",
            totalPrice: service.price,
            depositAmount,
            couponId,
            discountAmount,
            checkinCode: checkinCode(),
            note: input.note,
            holdExpiresAt: depositAmount > 0 ? holdDeadline() : null,
          })
          .returning();

        if (couponId) await incrementCouponUsage(couponId);

        return { ok: true, appointment: created } satisfies BookingResult;
      }

      return {
        ok: false,
        error: "این زمان همین لحظه توسط کاربر دیگری رزرو شد. زمان دیگری انتخاب کنید.",
        code: "conflict",
      } satisfies BookingResult;
    });
  } catch (error) {
    // unique(staff_id, starts_at) violation → concurrent booking of the same slot
    const message = error instanceof Error ? error.message : String(error);
    if (message.includes("appointments_staff_slot_unique") || message.includes("duplicate key")) {
      return {
        ok: false,
        error: "این زمان هم‌اکنون رزرو شد. لطفاً زمان دیگری انتخاب کنید.",
        code: "conflict",
      };
    }
    console.error("createBooking failed", error);
    throw error;
  }
}

export type AppointmentDetail = {
  appointment: Appointment;
  salonName: string;
  salonSlug: string;
  salonAddress: string;
  salonPhone: string | null;
  serviceName: string | null;
  serviceDuration: number | null;
  staffName: string | null;
  customerName: string | null;
  customerPhone: string | null;
};

export async function getAppointmentDetail(id: number): Promise<AppointmentDetail | null> {
  const [row] = await db
    .select({
      appointment: appointments,
      salonName: salons.name,
      salonSlug: salons.slug,
      salonAddress: salons.address,
      salonPhone: salons.phone,
      serviceName: services.name,
      serviceDuration: services.durationMinutes,
      staffName: staff.name,
      customerName: users.fullName,
      customerPhone: users.phone,
    })
    .from(appointments)
    .innerJoin(salons, eq(appointments.salonId, salons.id))
    .leftJoin(services, eq(appointments.serviceId, services.id))
    .leftJoin(staff, eq(appointments.staffId, staff.id))
    .leftJoin(users, eq(appointments.customerId, users.id))
    .where(eq(appointments.id, id))
    .limit(1);

  return row ?? null;
}

export async function listCustomerAppointments(customerId: number) {
  return db
    .select({
      appointment: appointments,
      salonName: salons.name,
      salonSlug: salons.slug,
      serviceName: services.name,
      staffName: staff.name,
    })
    .from(appointments)
    .innerJoin(salons, eq(appointments.salonId, salons.id))
    .leftJoin(services, eq(appointments.serviceId, services.id))
    .leftJoin(staff, eq(appointments.staffId, staff.id))
    .where(eq(appointments.customerId, customerId))
    .orderBy(desc(appointments.startsAt))
    .limit(50);
}

export function refundEligibility(appointment: Appointment) {
  const hoursToStart = (appointment.startsAt.getTime() - Date.now()) / 3_600_000;
  const paidDeposit = appointment.paymentStatus === "deposit_paid" || appointment.paymentStatus === "paid";
  return {
    hoursToStart,
    refundable: paidDeposit && hoursToStart >= FREE_CANCELLATION_HOURS,
    refundAmount:
      paidDeposit && hoursToStart >= FREE_CANCELLATION_HOURS ? appointment.depositAmount : 0,
  };
}

export type CancelResult =
  | { ok: true; refunded: boolean; refundAmount: number }
  | { ok: false; error: string };

export async function cancelBooking(
  appointmentId: number,
  customerId: number,
  reason?: string,
): Promise<CancelResult> {
  const [appointment] = await db
    .select()
    .from(appointments)
    .where(and(eq(appointments.id, appointmentId), eq(appointments.customerId, customerId)))
    .limit(1);

  if (!appointment) return { ok: false, error: "رزروی با این مشخصات برای شما پیدا نشد" };
  if (appointment.status === "cancelled") return { ok: false, error: "این رزرو قبلاً لغو شده است" };
  if (appointment.status === "completed") {
    return { ok: false, error: "رزرو انجام‌شده قابل لغو نیست" };
  }

  const { refundable, refundAmount } = refundEligibility(appointment);

  await db.transaction(async (tx) => {
    await tx
      .update(appointments)
      .set({
        status: "cancelled",
        cancelledAt: new Date(),
        paymentStatus: refundable ? "refunded" : appointment.paymentStatus,
        note: reason ? `${appointment.note ?? ""}\nدلیل لغو: ${reason}`.trim() : appointment.note,
      })
      .where(eq(appointments.id, appointment.id));

    if (refundable && refundAmount > 0) {
      await tx.insert(payments).values({
        appointmentId: appointment.id,
        userId: customerId,
        amount: -refundAmount,
        gateway: "zarinpal",
        status: "refunded",
      });
    }
  });

  await notifyUser(customerId, "booking_cancelled", {
    title: "رزرو شما لغو شد",
    body: refundable
      ? `مبلغ بیعانه ${formatToman(refundAmount)} طی ۷۲ ساعت آینده بازگردانده می‌شود.`
      : "طبق قوانین کنسلی، بیعانه این رزرو قابل بازگشت نیست.",
    href: `/booking/${appointment.id}/confirmation`,
  });

  return { ok: true, refunded: refundable, refundAmount };
}

/** Builds a downloadable .ics calendar entry for a confirmed booking. */
export function buildIcs(detail: AppointmentDetail): string {
  const format = (date: Date) => `${date.toISOString().replace(/[-:]/g, "").split(".")[0]}Z`;
  const summary = `${detail.serviceName ?? "نوبت زیبایی"} - ${detail.salonName}`;
  const description = [
    `کد رزرو: ${detail.appointment.checkinCode ?? detail.appointment.id}`,
    detail.staffName ? `متخصص: ${detail.staffName}` : "",
    `مبلغ: ${formatToman(detail.appointment.totalPrice)}`,
    `تاریخ: ${formatJalali(detail.appointment.startsAt)}`,
  ]
    .filter(Boolean)
    .join(" | ");

  return [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    "PRODID:-//Beauty Time//Booking//FA",
    "CALSCALE:GREGORIAN",
    "METHOD:PUBLISH",
    "BEGIN:VEVENT",
    `UID:booking-${detail.appointment.id}@zibatime.com`,
    `DTSTAMP:${format(new Date())}`,
    `DTSTART:${format(detail.appointment.startsAt)}`,
    `DTEND:${format(detail.appointment.endsAt)}`,
    `SUMMARY:${summary}`,
    `DESCRIPTION:${description}`,
    `LOCATION:${detail.salonAddress}`,
    "BEGIN:VALARM",
    "TRIGGER:-PT2H",
    "ACTION:DISPLAY",
    `DESCRIPTION:یادآوری نوبت ${detail.salonName}`,
    "END:VALARM",
    "END:VEVENT",
    "END:VCALENDAR",
  ].join("\r\n");
}

export function bookingSummaryText(detail: AppointmentDetail) {
  return `${detail.salonName} — ${detail.serviceName ?? ""} — ${formatJalali(
    detail.appointment.startsAt,
  )} ساعت ${toFa(
    `${String(detail.appointment.startsAt.getHours()).padStart(2, "0")}:${String(
      detail.appointment.startsAt.getMinutes(),
    ).padStart(2, "0")}`,
  )}`;
}


/* -------------------------------------------------------------------------- */
/*                     Phase 3: check-in & service completion                 */
/* -------------------------------------------------------------------------- */

export type StatusChangeResult = { ok: true; appointment: Appointment } | { ok: false; error: string };

export async function findAppointmentByCode(salonId: number, code: string) {
  const normalized = code.trim().toUpperCase();
  const numeric = Number(normalized.replace(/^BT/, ""));
  const [row] = await db
    .select()
    .from(appointments)
    .where(
      and(
        eq(appointments.salonId, salonId),
        sql`(${appointments.checkinCode} = ${normalized} or ${appointments.id} = ${Number.isInteger(numeric) ? numeric : -1})`,
      ),
    )
    .limit(1);
  return row ?? null;
}

export async function checkInAppointment(appointmentId: number, salonId: number): Promise<StatusChangeResult> {
  const [appointment] = await db
    .select()
    .from(appointments)
    .where(and(eq(appointments.id, appointmentId), eq(appointments.salonId, salonId)))
    .limit(1);
  if (!appointment) return { ok: false, error: "نوبت پیدا نشد" };
  if (appointment.status === "checked_in") return { ok: true, appointment };
  if (appointment.status !== "confirmed") {
    return { ok: false, error: `نوبت در وضعیت «${appointment.status}» قابل پذیرش نیست (باید تأییدشده باشد)` };
  }

  const [updated] = await db
    .update(appointments)
    .set({ status: "checked_in", checkedInAt: new Date() })
    .where(eq(appointments.id, appointment.id))
    .returning();

  if (updated.customerId) {
    await notifyUser(updated.customerId, "booking_checked_in", {
      title: "ورود شما به سالن ثبت شد",
      body: "خدمت شما به‌زودی آغاز می‌شود. از حضورتان متشکریم.",
      href: `/booking/${updated.id}/confirmation`,
    });
  }
  return { ok: true, appointment: updated };
}

export async function completeAppointment(appointmentId: number, salonId: number): Promise<StatusChangeResult> {
  const detail = await getAppointmentDetail(appointmentId);
  if (!detail || detail.appointment.salonId !== salonId) return { ok: false, error: "نوبت پیدا نشد" };
  const appointment = detail.appointment;
  if (appointment.status === "completed") return { ok: true, appointment };
  if (appointment.status !== "checked_in" && appointment.status !== "confirmed") {
    return { ok: false, error: "فقط نوبت‌های پذیرش‌شده قابل تکمیل هستند" };
  }

  const [updated] = await db
    .update(appointments)
    .set({
      status: "completed",
      completedAt: new Date(),
      paymentStatus: appointment.paymentStatus === "refunded" ? appointment.paymentStatus : "paid",
    })
    .where(eq(appointments.id, appointment.id))
    .returning();

  // earning is recorded the moment the service is completed (net of platform fee)
  await recordEarning({
    salonId,
    appointmentId: appointment.id,
    gross: appointment.totalPrice - appointment.discountAmount,
    description: `درآمد نوبت ${detail.serviceName ?? ""} — ${detail.customerName ?? "مشتری"}`,
  });

  if (updated.customerId) {
    await notifyUser(updated.customerId, "booking_completed", {
      title: `خدمت شما در ${detail.salonName} انجام شد`,
      body: "نظر شما به بهبود کیفیت خدمات کمک می‌کند. از داشبورد خود امتیاز دهید.",
      href: "/account?tab=appointments",
    });
  }
  return { ok: true, appointment: updated };
}
