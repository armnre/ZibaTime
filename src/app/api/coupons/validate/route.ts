import { NextResponse, type NextRequest } from "next/server";
import { and, eq } from "drizzle-orm";

import { db } from "@/db";
import { salons, services } from "@/db/schema";
import { couponValidateSchema, formatZodError } from "@/lib/validation";
import { getCurrentUser } from "@/server/auth/session";
import { validateCoupon } from "@/server/coupons";
import { clientIp, rateLimit } from "@/server/rate-limit";

export const dynamic = "force-dynamic";

export async function POST(request: NextRequest) {
  const limit = rateLimit(`coupon:${clientIp(request)}`, 30, 600);
  if (!limit.ok) return NextResponse.json({ error: "تعداد تلاش زیاد است" }, { status: 429 });

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "بدنه درخواست نامعتبر است" }, { status: 400 });
  }
  const parsed = couponValidateSchema.safeParse(body);
  if (!parsed.success) return NextResponse.json(formatZodError(parsed.error), { status: 400 });

  const [service] = await db
    .select({ price: services.price, salonId: services.salonId })
    .from(services)
    .where(and(eq(services.id, parsed.data.serviceId), eq(services.salonId, parsed.data.salonId)))
    .limit(1);
  if (!service) return NextResponse.json({ error: "خدمت یافت نشد" }, { status: 404 });

  const [salon] = await db
    .select({ depositPercent: salons.depositPercent })
    .from(salons)
    .where(eq(salons.id, parsed.data.salonId))
    .limit(1);

  const user = await getCurrentUser();
  const result = await validateCoupon({
    code: parsed.data.code,
    salonId: parsed.data.salonId,
    total: service.price,
    userId: user?.id ?? null,
  });
  if (!result.ok) return NextResponse.json({ ok: false, error: result.error }, { status: 400 });

  const deposit = Math.round((result.finalTotal * (salon?.depositPercent ?? 0)) / 100);
  return NextResponse.json({
    ok: true,
    code: result.coupon.code,
    discount: result.discount,
    total: service.price,
    finalTotal: result.finalTotal,
    depositAmount: deposit,
    description:
      result.coupon.type === "percent" ? `${result.coupon.value}٪ تخفیف` : `${result.coupon.value.toLocaleString("fa-IR")} تومان تخفیف`,
  });
}
