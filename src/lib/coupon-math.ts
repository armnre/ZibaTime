/**
 * Pure coupon maths — no database import, so it stays unit-testable.
 */

export type CouponLike = {
  type: "percent" | "amount";
  value: number;
  maxDiscount: number | null;
};

export function normalizeCouponCode(code: string): string {
  return code.trim().toUpperCase().replace(/\s+/g, "");
}

export function computeDiscount(coupon: CouponLike, total: number): number {
  let discount = coupon.type === "percent" ? Math.round((total * coupon.value) / 100) : coupon.value;
  if (coupon.maxDiscount) discount = Math.min(discount, coupon.maxDiscount);
  return Math.max(0, Math.min(discount, total));
}

/* -------------------------- wallet / platform fee ------------------------- */

/** Platform commission percent, clamped to 0–50. */
export function platformFeePercent(raw: unknown, fallback = 10): number {
  const value = Number(raw ?? fallback);
  return Number.isFinite(value) ? Math.min(Math.max(value, 0), 50) : fallback;
}

export function splitEarningWithRate(gross: number, feePercent: number) {
  const fee = Math.round((gross * feePercent) / 100);
  return { gross, fee, net: gross - fee };
}
