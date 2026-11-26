import { and, eq, sql } from "drizzle-orm";

import { db } from "@/db";
import { appointments, coupons, type Coupon } from "@/db/schema";
import { computeDiscount as compute, normalizeCouponCode as normalize } from "@/lib/coupon-math";

export { computeDiscount, normalizeCouponCode } from "@/lib/coupon-math";
export type { CouponLike } from "@/lib/coupon-math";

export type CouponCheck =
  | { ok: true; coupon: Coupon; discount: number; finalTotal: number }
  | { ok: false; error: string };

/** Validates a coupon against a salon + order total (+ optional per-user limit). */
export async function validateCoupon(input: {
  code: string;
  salonId: number;
  total: number;
  userId?: number | null;
}): Promise<CouponCheck> {
  const code = normalize(input.code);
  if (!code) return { ok: false, error: "کد تخفیف را وارد کنید" };

  const [coupon] = await db.select().from(coupons).where(eq(coupons.code, code)).limit(1);
  if (!coupon || !coupon.isActive) return { ok: false, error: "کد تخفیف معتبر نیست" };
  if (coupon.salonId && coupon.salonId !== input.salonId) {
    return { ok: false, error: "این کد برای این سالن قابل استفاده نیست" };
  }
  const now = Date.now();
  if (coupon.startsAt && coupon.startsAt.getTime() > now) {
    return { ok: false, error: "این کد هنوز فعال نشده است" };
  }
  if (coupon.expiresAt && coupon.expiresAt.getTime() < now) {
    return { ok: false, error: "این کد تخفیف منقضی شده است" };
  }
  if (coupon.usageLimit && coupon.usedCount >= coupon.usageLimit) {
    return { ok: false, error: "ظرفیت استفاده از این کد تمام شده است" };
  }
  if (input.total < coupon.minOrder) {
    return {
      ok: false,
      error: `حداقل مبلغ سفارش برای این کد ${coupon.minOrder.toLocaleString("fa-IR")} تومان است`,
    };
  }

  if (input.userId && coupon.perUserLimit > 0) {
    const [usage] = await db
      .select({ count: sql<number>`count(*)::int` })
      .from(appointments)
      .where(
        and(
          eq(appointments.couponId, coupon.id),
          eq(appointments.customerId, input.userId),
          sql`${appointments.status} <> 'cancelled'`,
        ),
      );
    if ((usage?.count ?? 0) >= coupon.perUserLimit) {
      return { ok: false, error: "شما قبلاً از این کد استفاده کرده‌اید" };
    }
  }

  const discount = compute(coupon, input.total);
  if (discount <= 0) return { ok: false, error: "این کد روی این سفارش تخفیفی ندارد" };

  return { ok: true, coupon, discount, finalTotal: input.total - discount };
}

export async function incrementCouponUsage(couponId: number) {
  await db
    .update(coupons)
    .set({ usedCount: sql`${coupons.usedCount} + 1` })
    .where(eq(coupons.id, couponId));
}
