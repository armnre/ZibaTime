import { NextResponse, type NextRequest } from "next/server";
import { and, asc, eq } from "drizzle-orm";

import { db } from "@/db";
import { services } from "@/db/schema";
import { formatZodError, serviceUpsertSchema } from "@/lib/validation";
import { readJson, withBusiness } from "@/server/business-api";

export const dynamic = "force-dynamic";

export async function GET(request: NextRequest) {
  return withBusiness(request, async ({ salon }) => {
    const rows = await db.select().from(services).where(eq(services.salonId, salon.id)).orderBy(asc(services.sortOrder), asc(services.id));
    return NextResponse.json({ data: rows });
  });
}

export async function POST(request: NextRequest) {
  return withBusiness(request, async ({ salon }) => {
    const parsed = serviceUpsertSchema.safeParse(await readJson(request));
    if (!parsed.success) return NextResponse.json(formatZodError(parsed.error), { status: 400 });
    const { id, ...data } = parsed.data;
    const values = {
      name: data.name,
      description: data.description || null,
      categoryId: data.categoryId ?? null,
      price: data.price,
      durationMinutes: data.durationMinutes,
      isActive: data.isActive ?? true,
    };
    if (id) {
      const [updated] = await db.update(services).set(values).where(and(eq(services.id, id), eq(services.salonId, salon.id))).returning();
      if (!updated) return NextResponse.json({ error: "خدمت پیدا نشد" }, { status: 404 });
      return NextResponse.json({ ok: true, data: updated });
    }
    const [created] = await db.insert(services).values({ ...values, salonId: salon.id }).returning();
    return NextResponse.json({ ok: true, data: created }, { status: 201 });
  });
}

export async function PATCH(request: NextRequest) {
  return withBusiness(request, async ({ salon }) => {
    const body = (await readJson(request)) as { id?: number; isActive?: boolean };
    if (!body.id) return NextResponse.json({ error: "شناسه خدمت الزامی است" }, { status: 400 });
    const [updated] = await db.update(services).set({ isActive: Boolean(body.isActive) }).where(and(eq(services.id, body.id), eq(services.salonId, salon.id))).returning();
    if (!updated) return NextResponse.json({ error: "خدمت پیدا نشد" }, { status: 404 });
    return NextResponse.json({ ok: true, data: updated });
  });
}
