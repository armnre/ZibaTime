import { NextResponse, type NextRequest } from "next/server";

import { formatZodError, searchQuerySchema } from "@/lib/validation";
import { searchMarketplace } from "@/server/queries";

export const dynamic = "force-dynamic";

export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url);
  const raw = Object.fromEntries(
    Array.from(searchParams.entries()).filter(([, value]) => value !== ""),
  );
  const parsed = searchQuerySchema.safeParse(raw);
  if (!parsed.success) return NextResponse.json(formatZodError(parsed.error), { status: 400 });

  try {
    const result = await searchMarketplace({
      ...parsed.data,
      availableToday: parsed.data.availableToday === "1" || parsed.data.availableToday === "true",
    });
    return NextResponse.json(result);
  } catch (error) {
    console.error("GET /api/search failed", error);
    return NextResponse.json({ error: "خطا در جست‌وجو" }, { status: 500 });
  }
}
