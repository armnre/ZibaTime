import { NextResponse } from "next/server";

import { getActiveStoriesBySlug } from "@/server/queries";

export const dynamic = "force-dynamic";

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ slug: string }> },
) {
  try {
    const { slug } = await params;
    const stories = await getActiveStoriesBySlug(slug);
    return NextResponse.json({ count: stories.length, data: stories });
  } catch (error) {
    console.error("GET /api/salons/[slug]/stories failed", error);
    return NextResponse.json({ error: "خطا در دریافت استوری‌ها" }, { status: 500 });
  }
}
