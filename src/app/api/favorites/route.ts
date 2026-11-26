import { NextResponse, type NextRequest } from "next/server";
import { and, desc, eq } from "drizzle-orm";

import { db } from "@/db";
import { favorites, salons } from "@/db/schema";
import { favoriteSchema, formatZodError } from "@/lib/validation";
import { getCurrentUser } from "@/server/auth/session";

export const dynamic = "force-dynamic";

export async function GET() {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ data: [], salonIds: [] });

  const rows = await db
    .select({ salon: salons, createdAt: favorites.createdAt })
    .from(favorites)
    .innerJoin(salons, eq(favorites.salonId, salons.id))
    .where(eq(favorites.userId, user.id))
    .orderBy(desc(favorites.createdAt));

  return NextResponse.json({
    data: rows,
    salonIds: rows.map((row) => row.salon.id),
  });
}

export async function POST(request: NextRequest) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json(
      { error: "برای افزودن به علاقه‌مندی‌ها وارد شوید", code: "unauthorized" },
      { status: 401 },
    );
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "بدنه درخواست نامعتبر است" }, { status: 400 });
  }

  const parsed = favoriteSchema.safeParse(body);
  if (!parsed.success) return NextResponse.json(formatZodError(parsed.error), { status: 400 });

  await db
    .insert(favorites)
    .values({ userId: user.id, salonId: parsed.data.salonId })
    .onConflictDoNothing();

  return NextResponse.json({ ok: true, favorited: true }, { status: 201 });
}

export async function DELETE(request: NextRequest) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: "ابتدا وارد شوید", code: "unauthorized" }, { status: 401 });
  }

  const { searchParams } = new URL(request.url);
  let payload: unknown = { salonId: searchParams.get("salonId") };
  if (!searchParams.get("salonId")) {
    try {
      payload = await request.json();
    } catch {
      payload = {};
    }
  }

  const parsed = favoriteSchema.safeParse(payload);
  if (!parsed.success) return NextResponse.json(formatZodError(parsed.error), { status: 400 });

  await db
    .delete(favorites)
    .where(and(eq(favorites.userId, user.id), eq(favorites.salonId, parsed.data.salonId)));

  return NextResponse.json({ ok: true, favorited: false });
}
