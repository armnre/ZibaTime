import { NextResponse, type NextRequest } from "next/server";

import { getFeaturedStoryGroups } from "@/server/queries";

export const dynamic = "force-dynamic";

export async function GET(request: NextRequest) {
  try {
    const limit = Number(new URL(request.url).searchParams.get("limit") ?? 12);
    const groups = await getFeaturedStoryGroups(
      Number.isFinite(limit) ? Math.min(Math.max(limit, 1), 30) : 12,
    );

    return NextResponse.json({
      count: groups.length,
      data: groups,
    });
  } catch (error) {
    console.error("GET /api/stories/featured failed", error);
    return NextResponse.json({ error: "خطا در دریافت استوری‌های فعال" }, { status: 500 });
  }
}
