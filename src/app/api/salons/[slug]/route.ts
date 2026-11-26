import { NextResponse } from "next/server";

import { getSalonBySlug } from "@/server/queries";

export const dynamic = "force-dynamic";

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ slug: string }> },
) {
  try {
    const { slug } = await params;
    const detail = await getSalonBySlug(slug);

    if (!detail) {
      return NextResponse.json({ error: "کسب‌وکار پیدا نشد" }, { status: 404 });
    }

    return NextResponse.json({ data: detail });
  } catch (error) {
    console.error("GET /api/salons/[slug] failed", error);
    return NextResponse.json({ error: "خطا در دریافت اطلاعات کسب‌وکار" }, { status: 500 });
  }
}
