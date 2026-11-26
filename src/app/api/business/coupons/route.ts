import { NextResponse, type NextRequest } from "next/server";
import { and, desc, eq } from "drizzle-orm";

import { db } from "@/db";
import { coupons } from "@/db/schema";
import { couponUpsertSchema, formatZodError } from "@/lib/validation";
import { readJson, withBusiness } from "@/server/business-api";
import { normalizeCouponCode } from "@/server/coupons";

export const dynamic = "force-dynamic";

export async function GET(request: NextRequest) {
  return withBusiness(request, async ({ salon }) => {
    const rows = await db.select().from(coupons).where(eq(coupons.salonId, salon.id)).orderBy(desc(coupons.createdAt));
    return NextResponse.json({ data: rows });
  });
}

export async function POST(request: NextRequest) {
  return withBusiness(request, async ({ salon }) => {
    const parsed = couponUpsertSchema.safeParse(await readJson(request));
    if (!parsed.success) return NextResponse.json(formatZodError(parsed.error), { status: 400 });
    const data = parsed.data;
    if (data.type === "percent" && data.value > 100) return NextResponse.json({ error: "درصد تخفیف حداکثر ۱۰۰ است" }, { status: 400 });
    try {
      const [created] = await db
        .insert(coupons)
        .values({
          code: normalizeCouponCode(data.code),
          salonId: salon.id,
          type: data.type,
          value: data.value,
          maxDiscount: data.maxDiscount || null,
          minOrder: data.minOrder ?? 0,
          usageLimit: data.usageLimit ?? null,
          perUserLimit: data.perUserLimit ?? 1,
          expiresAt: data.expiresAt ? new Date(data.expiresAt) : null,
        })
        .returning();
      return NextResponse.json({ ok: true, data: created }, { status: 201 });
    } catch (error) {
      const message = error instanceof Error ? error.message : "";
      if (message.includes("coupons_code_unique")) return NextResponse.json({ error: "این کد قبلاً استفاده شده است" }, { status: 409 });
      throw error;
    }
  });
}

export async function PATCH(request: NextRequest) {
  return withBusiness(request, async ({ salon }) => {
    const body = (await readJson(request)) as { id?: number; isActive?: boolean };
    if (!body.id) return NextResponse.json({ error: "شناسه کوپن الزامی است" }, { status: 400 });
    const [updated] = await db.update(coupons).set({ isActive: Boolean(body.isActive) }).where(and(eq(coupons.id, body.id), eq(coupons.salonId, salon.id))).returning();
    if (!updated) return NextResponse.json({ error: "کوپن پیدا نشد" }, { status: 404 });
    return NextResponse.json({ ok: true, data: updated });
  });
}
