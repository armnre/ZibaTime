import { and, eq, gte, inArray, lt, ne, or, isNull, gt, sql } from "drizzle-orm";

import { db } from "@/db";
import { appointments, salons, services, staff, type WorkingHour } from "@/db/schema";
import {
  buildDaySlots,
  HOLD_MINUTES,
  SLOT_STEP_MINUTES,
  weekdayNameFa,
  type BusyInterval,
  type DayAvailability,
  type SlotCandidate,
} from "@/lib/scheduling";

export {
  buildDaySlots,
  hasConflict,
  localDateKey,
  minutesToLabel,
  overlaps,
  toMinutes,
  weekdayNameFa,
  HOLD_MINUTES,
  SLOT_STEP_MINUTES,
} from "@/lib/scheduling";
export type { BusyInterval, DayAvailability, SlotCandidate } from "@/lib/scheduling";

/* -------------------------------------------------------------------------- */
/*                            Database-backed engine                          */
/* -------------------------------------------------------------------------- */

/** Bookings that really occupy a slot (cancelled/no-show and expired holds don't). */
export function activeBookingFilter() {
  return and(
    inArray(appointments.status, ["pending", "confirmed", "checked_in"]),
    // a `pending` booking only blocks the slot while its payment hold is alive
    or(
      ne(appointments.status, "pending"),
      isNull(appointments.holdExpiresAt),
      gt(appointments.holdExpiresAt, new Date()),
    ),
  );
}

export async function getBusyIntervals(options: {
  salonId: number;
  from: Date;
  to: Date;
  staffId?: number | null;
}): Promise<BusyInterval[]> {
  const rows = await db
    .select({
      staffId: appointments.staffId,
      startsAt: appointments.startsAt,
      endsAt: appointments.endsAt,
    })
    .from(appointments)
    .where(
      and(
        eq(appointments.salonId, options.salonId),
        gte(appointments.startsAt, options.from),
        lt(appointments.startsAt, options.to),
        activeBookingFilter(),
        options.staffId ? eq(appointments.staffId, options.staffId) : undefined,
      ),
    );

  return rows.map((row) => ({
    staffId: row.staffId,
    start: row.startsAt.getTime(),
    end: row.endsAt.getTime(),
  }));
}

export type AvailabilityRequest = {
  salonSlug?: string;
  salonId?: number;
  serviceId: number;
  staffId?: number | null;
  /** first day (inclusive), defaults to today */
  from?: Date;
  days?: number;
};

export type AvailabilityResponse = {
  salonId: number;
  serviceId: number;
  serviceName: string;
  durationMinutes: number;
  price: number;
  depositPercent: number;
  depositAmount: number;
  staff: { id: number; name: string; specialty: string; avatarUrl: string | null }[];
  days: DayAvailability[];
};

export async function getAvailability(
  request: AvailabilityRequest,
): Promise<AvailabilityResponse | null> {
  const [salon] = await db
    .select()
    .from(salons)
    .where(
      request.salonId ? eq(salons.id, request.salonId) : eq(salons.slug, request.salonSlug ?? ""),
    )
    .limit(1);
  if (!salon) return null;

  const [service] = await db
    .select()
    .from(services)
    .where(and(eq(services.id, request.serviceId), eq(services.salonId, salon.id)))
    .limit(1);
  if (!service) return null;

  const salonStaff = await db
    .select()
    .from(staff)
    .where(and(eq(staff.salonId, salon.id), eq(staff.isActive, true)));

  const selectedStaff = request.staffId
    ? salonStaff.filter((member) => member.id === request.staffId)
    : salonStaff;
  if (selectedStaff.length === 0) {
    return {
      salonId: salon.id,
      serviceId: service.id,
      serviceName: service.name,
      durationMinutes: service.durationMinutes,
      price: service.price,
      depositPercent: salon.depositPercent,
      depositAmount: Math.round((service.price * salon.depositPercent) / 100),
      staff: [],
      days: [],
    };
  }

  const days = Math.min(Math.max(request.days ?? 14, 1), 30);
  const from = request.from ? new Date(request.from) : new Date();
  from.setHours(0, 0, 0, 0);
  const to = new Date(from.getTime() + days * 86_400_000);

  const busy = await getBusyIntervals({
    salonId: salon.id,
    from,
    to,
    staffId: request.staffId ?? null,
  });

  const workingHours = (salon.workingHours ?? []) as WorkingHour[];
  const staffIds = selectedStaff.map((member) => member.id);

  const dayList: DayAvailability[] = [];
  for (let index = 0; index < days; index += 1) {
    const day = new Date(from.getTime() + index * 86_400_000);
    const weekday = weekdayNameFa(day);
    const workingHour = workingHours.find((hour) => hour.day === weekday);
    dayList.push(
      buildDaySlots({
        day,
        workingHour,
        durationMinutes: service.durationMinutes,
        staffIds,
        busy,
      }),
    );
  }

  return {
    salonId: salon.id,
    serviceId: service.id,
    serviceName: service.name,
    durationMinutes: service.durationMinutes,
    price: service.price,
    depositPercent: salon.depositPercent,
    depositAmount: Math.round((service.price * salon.depositPercent) / 100),
    staff: selectedStaff.map((member) => ({
      id: member.id,
      name: member.name,
      specialty: member.specialty,
      avatarUrl: member.avatarUrl,
    })),
    days: dayList,
  };
}

/** Salons that still have at least one free slot today (used by the search filter). */
export async function salonIdsWithAvailabilityToday(salonIds: number[]): Promise<Set<number>> {
  if (salonIds.length === 0) return new Set();

  const startOfDay = new Date();
  startOfDay.setHours(0, 0, 0, 0);
  const endOfDay = new Date(startOfDay.getTime() + 86_400_000);

  const [staffRows, busyRows, salonRows] = await Promise.all([
    db
      .select({ id: staff.id, salonId: staff.salonId })
      .from(staff)
      .where(and(inArray(staff.salonId, salonIds), eq(staff.isActive, true))),
    db
      .select({
        salonId: appointments.salonId,
        staffId: appointments.staffId,
        startsAt: appointments.startsAt,
        endsAt: appointments.endsAt,
      })
      .from(appointments)
      .where(
        and(
          inArray(appointments.salonId, salonIds),
          gte(appointments.startsAt, startOfDay),
          lt(appointments.startsAt, endOfDay),
          activeBookingFilter(),
        ),
      ),
    db
      .select({ id: salons.id, workingHours: salons.workingHours })
      .from(salons)
      .where(inArray(salons.id, salonIds)),
  ]);

  const result = new Set<number>();
  for (const salon of salonRows) {
    const ids = staffRows.filter((row) => row.salonId === salon.id).map((row) => row.id);
    if (ids.length === 0) continue;
    const hours = (salon.workingHours ?? []) as WorkingHour[];
    const today = new Date();
    const workingHour = hours.find((hour) => hour.day === weekdayNameFa(today));
    const day = buildDaySlots({
      day: today,
      workingHour,
      durationMinutes: 60,
      staffIds: ids,
      busy: busyRows
        .filter((row) => row.salonId === salon.id)
        .map((row) => ({
          staffId: row.staffId,
          start: row.startsAt.getTime(),
          end: row.endsAt.getTime(),
        })),
    });
    if (day.slots.length > 0) result.add(salon.id);
  }
  return result;
}

/** Releases holds of unpaid pending bookings — called lazily before availability queries. */
export async function releaseExpiredHolds(): Promise<number> {
  const result = await db
    .update(appointments)
    .set({ status: "cancelled", cancelledAt: new Date() })
    .where(
      and(
        eq(appointments.status, "pending"),
        eq(appointments.paymentStatus, "unpaid"),
        lt(appointments.holdExpiresAt, new Date()),
      ),
    )
    .returning({ id: appointments.id });
  return result.length;
}

export const holdDeadline = () => new Date(Date.now() + HOLD_MINUTES * 60_000);

export const bookingConflictSql = (staffId: number, startsAt: Date, endsAt: Date) =>
  sql`exists (
    select 1 from ${appointments} a
    where a.staff_id = ${staffId}
      and a.status in ('pending','confirmed','checked_in')
      and (a.status <> 'pending' or a.hold_expires_at is null or a.hold_expires_at > now())
      and a.starts_at < ${endsAt.toISOString()}
      and a.ends_at > ${startsAt.toISOString()}
  )`;
