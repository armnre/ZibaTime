import { describe, expect, it } from "vitest";

import {
  buildDaySlots,
  localDateKey,
  minutesToLabel,
  overlaps,
  toMinutes,
  weekdayNameFa,
} from "@/lib/scheduling";
import type { WorkingHour } from "@/db/schema";

const openHour = (day: string, open = "10:00", close = "18:00"): WorkingHour => ({
  day,
  open,
  close,
  closed: false,
});

/** A fixed reference day far enough in the future to avoid lead-time filtering. */
function futureDay(daysAhead = 3): Date {
  const date = new Date();
  date.setDate(date.getDate() + daysAhead);
  date.setHours(0, 0, 0, 0);
  return date;
}

describe("time helpers", () => {
  it("converts HH:mm to minutes and back", () => {
    expect(toMinutes("09:30")).toBe(570);
    expect(toMinutes("00:00")).toBe(0);
    expect(minutesToLabel(570)).toBe("09:30");
    expect(minutesToLabel(600)).toBe("10:00");
  });

  it("detects interval overlap correctly", () => {
    expect(overlaps(100, 200, 150, 250)).toBe(true);
    expect(overlaps(100, 200, 200, 300)).toBe(false); // back-to-back is allowed
    expect(overlaps(100, 200, 50, 100)).toBe(false);
    expect(overlaps(100, 200, 120, 130)).toBe(true);
  });

  it("maps weekdays to the Persian week (starting Saturday)", () => {
    // 2026-03-21 is a Saturday
    expect(weekdayNameFa(new Date("2026-03-21T08:00:00"))).toBe("شنبه");
    expect(weekdayNameFa(new Date("2026-03-22T08:00:00"))).toBe("یکشنبه");
    expect(weekdayNameFa(new Date("2026-03-27T08:00:00"))).toBe("جمعه");
  });

  it("builds a stable local date key", () => {
    expect(localDateKey(new Date(2026, 2, 5, 13, 0))).toBe("2026-03-05");
  });
});

describe("buildDaySlots — availability engine", () => {
  it("returns no slots when the salon is closed that day", () => {
    const day = futureDay();
    const result = buildDaySlots({
      day,
      workingHour: { day: weekdayNameFa(day), open: null, close: null, closed: true },
      durationMinutes: 60,
      staffIds: [1, 2],
      busy: [],
    });

    expect(result.closed).toBe(true);
    expect(result.slots).toHaveLength(0);
  });

  it("generates slots on a 30-minute grid inside working hours", () => {
    const day = futureDay();
    const result = buildDaySlots({
      day,
      workingHour: openHour(weekdayNameFa(day), "10:00", "13:00"),
      durationMinutes: 60,
      staffIds: [1],
      busy: [],
    });

    // 10:00 → 12:00 starts (12:00+60 = 13:00 fits exactly)
    expect(result.slots.map((slot) => slot.label)).toEqual([
      "10:00",
      "10:30",
      "11:00",
      "11:30",
      "12:00",
    ]);
    expect(result.closed).toBe(false);
  });

  it("never generates a slot that ends after closing time", () => {
    const day = futureDay();
    const result = buildDaySlots({
      day,
      workingHour: openHour(weekdayNameFa(day), "10:00", "12:00"),
      durationMinutes: 90,
      staffIds: [1],
      busy: [],
    });

    expect(result.slots.map((slot) => slot.label)).toEqual(["10:00", "10:30"]);
  });

  it("excludes slots overlapping an existing booking of the only specialist", () => {
    const day = futureDay();
    const busyStart = new Date(day);
    busyStart.setHours(11, 0, 0, 0);
    const busyEnd = new Date(day);
    busyEnd.setHours(12, 0, 0, 0);

    const result = buildDaySlots({
      day,
      workingHour: openHour(weekdayNameFa(day), "10:00", "13:00"),
      durationMinutes: 60,
      staffIds: [7],
      busy: [{ staffId: 7, start: busyStart.getTime(), end: busyEnd.getTime() }],
    });

    const labels = result.slots.map((slot) => slot.label);
    expect(labels).not.toContain("10:30"); // 10:30-11:30 overlaps
    expect(labels).not.toContain("11:00");
    expect(labels).not.toContain("11:30");
    expect(labels).toContain("10:00");
    expect(labels).toContain("12:00");
  });

  it("keeps the slot when at least one other specialist is free ('any specialist')", () => {
    const day = futureDay();
    const busyStart = new Date(day);
    busyStart.setHours(11, 0, 0, 0);
    const busyEnd = new Date(day);
    busyEnd.setHours(12, 0, 0, 0);

    const result = buildDaySlots({
      day,
      workingHour: openHour(weekdayNameFa(day), "10:00", "13:00"),
      durationMinutes: 60,
      staffIds: [7, 9],
      busy: [{ staffId: 7, start: busyStart.getTime(), end: busyEnd.getTime() }],
    });

    const slot11 = result.slots.find((slot) => slot.label === "11:00");
    expect(slot11).toBeDefined();
    expect(slot11?.availableStaffIds).toEqual([9]);
  });

  it("drops the slot when every specialist is busy", () => {
    const day = futureDay();
    const start = new Date(day);
    start.setHours(11, 0, 0, 0);
    const end = new Date(day);
    end.setHours(12, 0, 0, 0);

    const result = buildDaySlots({
      day,
      workingHour: openHour(weekdayNameFa(day), "10:00", "13:00"),
      durationMinutes: 60,
      staffIds: [1, 2],
      busy: [
        { staffId: 1, start: start.getTime(), end: end.getTime() },
        { staffId: 2, start: start.getTime(), end: end.getTime() },
      ],
    });

    expect(result.slots.map((slot) => slot.label)).not.toContain("11:00");
  });

  it("respects the minimum lead time for today", () => {
    const now = new Date();
    now.setHours(11, 0, 0, 0);
    const today = new Date(now);
    today.setHours(0, 0, 0, 0);

    const result = buildDaySlots({
      day: today,
      workingHour: openHour(weekdayNameFa(today), "09:00", "20:00"),
      durationMinutes: 60,
      staffIds: [1],
      busy: [],
      now,
      leadMinutes: 60,
    });

    // nothing earlier than 12:00 may be offered
    expect(result.slots.every((slot) => new Date(slot.start).getTime() >= now.getTime() + 3_600_000)).toBe(
      true,
    );
    expect(result.slots.map((slot) => slot.label)).not.toContain("09:00");
  });
});
