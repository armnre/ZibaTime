import { NextResponse, type NextRequest } from "next/server";
import { and, desc, eq } from "drizzle-orm";

import { db } from "@/db";
import { follows, salons } from "@/db/schema";
import { followSchema, formatZodError } from "@/lib/validation";
import { getCurrentUser } from "@/server/auth/session";

export const dynamic = "force-dynamic";

export async function GET() {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ data: [], salonIds: [] });
  const rows = await db
    .select({ salon: salons, createdAt: follows.createdAt })
    .from(follows)
    .innerJoin(salons, eq(follows.salonId, salons.id))
    .where(eq(follows.userId, user.id))
    .orderBy(desc(follows.createdAt));
  return NextResponse.json({ data: rows, salonIds: rows.map((row) => row.salon.id) });
}

async function parse(request: NextRequest) {
  const { searchParams } = new URL(request.url);
  if (searchParams.get("salonId")) return followSchema.safeParse({ salonId: searchParams.get("salonId") });
  try {
    return followSchema.safeParse(await request.json());
  } catch {
    return followSchema.safeParse({});
  }
}

export async function POST(request: NextRequest) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "برای دنبال‌کردن وارد شوید", code: "unauthorized" }, { status: 401 });
  const parsed = await parse(request);
  if (!parsed.success) return NextResponse.json(formatZodError(parsed.error), { status: 400 });
  await db.insert(follows).values({ userId: user.id, salonId: parsed.data.salonId }).onConflictDoNothing();
  return NextResponse.json({ ok: true, following: true }, { status: 201 });
}

export async function DELETE(request: NextRequest) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "ابتدا وارد شوید", code: "unauthorized" }, { status: 401 });
  const parsed = await parse(request);
  if (!parsed.success) return NextResponse.json(formatZodError(parsed.error), { status: 400 });
  await db.delete(follows).where(and(eq(follows.userId, user.id), eq(follows.salonId, parsed.data.salonId)));
  return NextResponse.json({ ok: true, following: false });
}
