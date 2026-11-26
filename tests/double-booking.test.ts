import { describe, expect, it } from "vitest";

import { buildDaySlots, overlaps, weekdayNameFa } from "@/lib/scheduling";

/**
 * Double-booking prevention is enforced on three layers:
 *  1. the availability engine never offers an occupied slot (covered here),
 *  2. `createBooking` re-checks conflicts inside a transaction + advisory lock,
 *  3. the unique index `appointments_staff_slot_unique(staff_id, starts_at)`.
 *
 * These tests cover layer 1 plus the conflict predicate shared with layers 2/3.
 */

type Booking = { staffId: number; start: number; end: number };

function conflicts(existing: Booking[], candidate: Booking): boolean {
  return existing.some(
    (booking) =>
      booking.staffId === candidate.staffId &&
      overlaps(candidate.start, candidate.end, booking.start, booking.end),
  );
}

const HOUR = 3_600_000;

describe("double booking prevention", () => {
  const base = new Date(2026, 5, 10, 10, 0, 0, 0).getTime();

  it("rejects an identical slot for the same specialist", () => {
    const existing: Booking[] = [{ staffId: 3, start: base, end: base + HOUR }];
    expect(conflicts(existing, { staffId: 3, start: base, end: base + HOUR })).toBe(true);
  });

  it("rejects a partially overlapping slot for the same specialist", () => {
    const existing: Booking[] = [{ staffId: 3, start: base, end: base + 2 * HOUR }];
    expect(conflicts(existing, { staffId: 3, start: base + HOUR, end: base + 3 * HOUR })).toBe(true);
    expect(conflicts(existing, { staffId: 3, start: base - HOUR, end: base + HOUR })).toBe(true);
  });

  it("allows a back-to-back slot (end === next start)", () => {
    const existing: Booking[] = [{ staffId: 3, start: base, end: base + HOUR }];
    expect(conflicts(existing, { staffId: 3, start: base + HOUR, end: base + 2 * HOUR })).toBe(false);
  });

  it("allows the same time for a different specialist", () => {
    const existing: Booking[] = [{ staffId: 3, start: base, end: base + HOUR }];
    expect(conflicts(existing, { staffId: 4, start: base, end: base + HOUR })).toBe(false);
  });

  it("availability engine never offers a slot that would conflict", () => {
    const day = new Date();
    day.setDate(day.getDate() + 2);
    day.setHours(0, 0, 0, 0);

    const busyStart = new Date(day);
    busyStart.setHours(14, 0, 0, 0);
    const busyEnd = new Date(day);
    busyEnd.setHours(15, 30, 0, 0);

    const busy = [{ staffId: 5, start: busyStart.getTime(), end: busyEnd.getTime() }];

    const result = buildDaySlots({
      day,
      workingHour: { day: weekdayNameFa(day), open: "10:00", close: "20:00", closed: false },
      durationMinutes: 60,
      staffIds: [5],
      busy,
    });

    for (const slot of result.slots) {
      const candidate = {
        staffId: 5,
        start: new Date(slot.start).getTime(),
        end: new Date(slot.end).getTime(),
      };
      expect(conflicts(busy, candidate)).toBe(false);
    }

    // and the busy window itself is truly gone
    expect(result.slots.map((slot) => slot.label)).not.toContain("14:00");
    expect(result.slots.map((slot) => slot.label)).not.toContain("15:00");
    expect(result.slots.map((slot) => slot.label)).toContain("15:30");
  });

  it("two sequential bookings on the same specialist cannot occupy one slot", () => {
    const booked: Booking[] = [];
    const slot = { staffId: 8, start: base, end: base + HOUR };

    // first customer wins
    if (!conflicts(booked, slot)) booked.push(slot);
    // second customer racing for the same slot must be rejected
    const secondAccepted = !conflicts(booked, { ...slot });

    expect(booked).toHaveLength(1);
    expect(secondAccepted).toBe(false);
  });
});
