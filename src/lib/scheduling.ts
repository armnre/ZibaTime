import type { WorkingHour } from "@/db/schema";
import { WEEK_DAYS_FA } from "@/lib/utils";

/**
 * Pure scheduling core of the Availability Engine.
 * Deliberately free of any database import so it stays unit-testable.
 */

export const SLOT_STEP_MINUTES = 30;
/** Unpaid `pending` bookings block a slot for this long, then it is released. */
export const HOLD_MINUTES = 10;
/** Minimum lead time between "now" and a bookable slot. */
export const DEFAULT_LEAD_MINUTES = 60;

export type BusyInterval = { staffId: number | null; start: number; end: number };

export type SlotCandidate = {
  /** ISO datetime of the slot start */
  start: string;
  /** ISO datetime of the slot end */
  end: string;
  /** "09:30" */
  label: string;
  /** specialists free for this exact slot */
  availableStaffIds: number[];
};

export type DayAvailability = {
  /** yyyy-mm-dd (local) */
  date: string;
  weekday: string;
  closed: boolean;
  slots: SlotCandidate[];
};

export function toMinutes(time: string): number {
  const [h, m] = time.split(":").map(Number);
  return h * 60 + (m || 0);
}

export function minutesToLabel(minutes: number): string {
  const h = Math.floor(minutes / 60);
  const m = minutes % 60;
  return `${String(h).padStart(2, "0")}:${String(m).padStart(2, "0")}`;
}

/** JS week (0=Sunday) → Persian week label (starts on Saturday). */
export function weekdayNameFa(date: Date): string {
  return WEEK_DAYS_FA[(date.getDay() + 1) % 7];
}

export function localDateKey(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, "0");
  const d = String(date.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

/** Half-open interval overlap: back-to-back bookings do **not** overlap. */
export function overlaps(aStart: number, aEnd: number, bStart: number, bEnd: number): boolean {
  return aStart < bEnd && bStart < aEnd;
}

export function hasConflict(
  busy: BusyInterval[],
  candidate: { staffId: number; start: number; end: number },
): boolean {
  return busy.some(
    (interval) =>
      interval.staffId === candidate.staffId &&
      overlaps(candidate.start, candidate.end, interval.start, interval.end),
  );
}

/**
 * Generates the bookable slots of a single day:
 * inside working hours, long enough for the service, and free for ≥1 specialist.
 */
export function buildDaySlots(options: {
  day: Date;
  workingHour: WorkingHour | undefined;
  durationMinutes: number;
  staffIds: number[];
  busy: BusyInterval[];
  now?: Date;
  stepMinutes?: number;
  leadMinutes?: number;
}): DayAvailability {
  const {
    day,
    workingHour,
    durationMinutes,
    staffIds,
    busy,
    now = new Date(),
    stepMinutes = SLOT_STEP_MINUTES,
    leadMinutes = DEFAULT_LEAD_MINUTES,
  } = options;

  const weekday = weekdayNameFa(day);
  const base: DayAvailability = { date: localDateKey(day), weekday, closed: true, slots: [] };

  if (!workingHour || workingHour.closed || !workingHour.open || !workingHour.close) return base;

  const openMinutes = toMinutes(workingHour.open);
  const closeMinutes = toMinutes(workingHour.close);
  if (closeMinutes - openMinutes < durationMinutes) return { ...base, closed: false };

  const dayStart = new Date(day);
  dayStart.setHours(0, 0, 0, 0);
  const earliest = now.getTime() + leadMinutes * 60_000;

  const slots: SlotCandidate[] = [];

  for (let minute = openMinutes; minute + durationMinutes <= closeMinutes; minute += stepMinutes) {
    const start = new Date(dayStart.getTime() + minute * 60_000);
    const end = new Date(start.getTime() + durationMinutes * 60_000);
    if (start.getTime() < earliest) continue;

    const freeStaff = staffIds.filter(
      (id) => !hasConflict(busy, { staffId: id, start: start.getTime(), end: end.getTime() }),
    );
    if (freeStaff.length === 0) continue;

    slots.push({
      start: start.toISOString(),
      end: end.toISOString(),
      label: minutesToLabel(minute),
      availableStaffIds: freeStaff,
    });
  }

  return { ...base, closed: false, slots };
}
