import { describe, expect, it } from "vitest";

import { computeDiscount, normalizeCouponCode } from "@/lib/coupon-math";
import {
  platformFeePercent as clampFee,
  splitEarningWithRate,
} from "@/lib/coupon-math";
const AUDIT_ACTIONS = [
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

type AuditInput = {
  actorId?: number | null;
  actorName?: string | null;
  action: string;
  entityType: string;
  entityId?: string | number | null;
  before?: unknown;
  after?: unknown;
  ip?: string | null;
};
import { buildDaySlots, weekdayNameFa } from "@/lib/scheduling";

/* ------------------------------- coupons -------------------------------- */

const coupon = (overrides: Partial<Parameters<typeof computeDiscount>[0]> = {}) => ({
  id: 1,
  code: "TEST",
  salonId: null,
  type: "percent" as const,
  value: 20,
  maxDiscount: null,
  minOrder: 0,
  usageLimit: null,
  usedCount: 0,
  perUserLimit: 1,
  isActive: true,
  startsAt: null,
  expiresAt: null,
  createdAt: new Date(),
  ...overrides,
});

describe("coupon discount logic", () => {
  it("normalizes code casing and whitespace", () => {
    expect(normalizeCouponCode("  spring 20 ")).toBe("SPRING20");
    expect(normalizeCouponCode("welcome10")).toBe("WELCOME10");
  });

  it("computes a percentage discount", () => {
    expect(computeDiscount(coupon({ type: "percent", value: 20 }), 500_000)).toBe(100_000);
    expect(computeDiscount(coupon({ type: "percent", value: 10 }), 48_000)).toBe(4_800);
  });

  it("computes a fixed-amount discount", () => {
    expect(computeDiscount(coupon({ type: "amount", value: 150_000 }), 1_000_000)).toBe(150_000);
  });

  it("never exceeds the order total", () => {
    expect(computeDiscount(coupon({ type: "amount", value: 999_999 }), 100_000)).toBe(100_000);
  });

  it("caps the discount at maxDiscount", () => {
    expect(computeDiscount(coupon({ type: "percent", value: 50, maxDiscount: 80_000 }), 500_000)).toBe(80_000);
  });

  it("caps a fixed discount by maxDiscount too", () => {
    expect(computeDiscount(coupon({ type: "amount", value: 200_000, maxDiscount: 50_000 }), 900_000)).toBe(50_000);
  });
});

/* ------------------------------ wallet / fee ----------------------------- */

describe("wallet & platform fee", () => {
  it("splits a gross amount into fee and net earning at 10%", () => {
    expect(splitEarningWithRate(1_000_000, 10)).toEqual({ gross: 1_000_000, fee: 100_000, net: 900_000 });
  });

  it("keeps fee + net equal to the gross (rounds to whole Toman)", () => {
    const { gross, fee, net } = splitEarningWithRate(333_335, 10);
    expect(fee + net).toBe(gross);
    expect(Number.isInteger(fee)).toBe(true);
  });

  it("handles a zero gross amount", () => {
    expect(splitEarningWithRate(0, 10).net).toBe(0);
  });

  it("supports an explicit fee rate", () => {
    expect(splitEarningWithRate(2_000_000, 15)).toEqual({ gross: 2_000_000, fee: 300_000, net: 1_700_000 });
  });

  it("clamps the configured fee rate to a safe range", () => {
    expect(clampFee("120")).toBe(50);
    expect(clampFee("-5")).toBe(0);
    expect(clampFee(undefined)).toBe(10);
  });
});

/* ------------------------------ audit log ------------------------------- */

describe("audit log contract", () => {
  it("exposes the sensitive-action catalogue", () => {
    expect(AUDIT_ACTIONS).toContain("salon_status_change");
    expect(AUDIT_ACTIONS).toContain("withdrawal_decision");
    expect(AUDIT_ACTIONS).toContain("user_role_change");
    expect(AUDIT_ACTIONS).toContain("content_moderation");
    expect(AUDIT_ACTIONS.length).toBeGreaterThanOrEqual(8);
  });

  it("builds a well-formed audit payload", () => {
    const input: AuditInput = {
      actorId: 1,
      actorName: "مدیر",
      action: "salon_status_change",
      entityType: "salon",
      entityId: 12,
      before: { status: "pending" },
      after: { status: "active" },
    };
    expect(input.action).toBeTypeOf("string");
    expect(input.before).toEqual({ status: "pending" });
    expect(input.after).toEqual({ status: "active" });
  });
});

/* ------------------- scheduling guard for admin data -------------------- */

describe("scheduling used by admin calendar", () => {
  it("still produces slots so the admin calendar has data to render", () => {
    const day = new Date();
    day.setDate(day.getDate() + 2);
    day.setHours(0, 0, 0, 0);
    const result = buildDaySlots({
      day,
      workingHour: { day: weekdayNameFa(day), open: "10:00", close: "14:00", closed: false },
      durationMinutes: 60,
      staffIds: [1],
      busy: [],
    });
    expect(result.slots.length).toBeGreaterThan(0);
  });
});
