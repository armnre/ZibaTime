import { NextResponse, type NextRequest } from "next/server";
import { and, asc, eq } from "drizzle-orm";

import { db } from "@/db";
import { staff } from "@/db/schema";
import { formatZodError, staffUpsertSchema } from "@/lib/validation";
import { readJson, withBusiness } from "@/server/business-api";

export const dynamic = "force-dynamic";

export async function GET(request: NextRequest) {
  return withBusiness(request, async ({ salon }) => {
    const rows = await db.select().from(staff).where(eq(staff.salonId, salon.id)).orderBy(asc(staff.id));
    return NextResponse.json({ data: rows });
  });
}

export async function POST(request: NextRequest) {
  return withBusiness(request, async ({ salon }) => {
    const parsed = staffUpsertSchema.safeParse(await readJson(request));
    if (!parsed.success) return NextResponse.json(formatZodError(parsed.error), { status: 400 });
    const { id, ...data } = parsed.data;
    const values = {
      name: data.name,
      specialty: data.specialty,
      bio: data.bio || null,
      avatarUrl: data.avatarUrl || "/images/staff/staff-1.jpg",
      experienceYears: data.experienceYears ?? 1,
      workingHours: data.workingHours ?? [],
      isActive: data.isActive ?? true,
    };
    if (id) {
      const [updated] = await db.update(staff).set(values).where(and(eq(staff.id, id), eq(staff.salonId, salon.id))).returning();
      if (!updated) return NextResponse.json({ error: "متخصص پیدا نشد" }, { status: 404 });
      return NextResponse.json({ ok: true, data: updated });
    }
    const [created] = await db.insert(staff).values({ ...values, salonId: salon.id }).returning();
    return NextResponse.json({ ok: true, data: created }, { status: 201 });
  });
}

export async function PATCH(request: NextRequest) {
  return withBusiness(request, async ({ salon }) => {
    const body = (await readJson(request)) as { id?: number; isActive?: boolean };
    if (!body.id) return NextResponse.json({ error: "شناسه متخصص الزامی است" }, { status: 400 });
    const [updated] = await db.update(staff).set({ isActive: Boolean(body.isActive) }).where(and(eq(staff.id, body.id), eq(staff.salonId, salon.id))).returning();
    if (!updated) return NextResponse.json({ error: "متخصص پیدا نشد" }, { status: 404 });
    return NextResponse.json({ ok: true, data: updated });
  });
}
