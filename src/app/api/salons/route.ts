import { NextResponse, type NextRequest } from "next/server";

import { getSalonServiceTags, searchSalons } from "@/server/queries";

export const dynamic = "force-dynamic";

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const featured = searchParams.get("featured") === "true";
    const query = searchParams.get("q") ?? undefined;
    const city = searchParams.get("city") ?? undefined;
    const limit = Number(searchParams.get("limit") ?? 12);

    const salons = await searchSalons({
      featured,
      query,
      city,
      limit: Number.isFinite(limit) ? Math.min(Math.max(limit, 1), 50) : 12,
    });
    const tags = await getSalonServiceTags(salons.map((salon) => salon.id));

    return NextResponse.json({
      count: salons.length,
      data: salons.map((salon) => ({ ...salon, tags: tags[salon.id] ?? [] })),
    });
  } catch (error) {
    console.error("GET /api/salons failed", error);
    return NextResponse.json({ error: "خطا در دریافت سالن‌ها" }, { status: 500 });
  }
}
