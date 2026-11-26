import { NextResponse, type NextRequest } from "next/server";

import { createStorySchema, formatZodError } from "@/lib/validation";
import { createStory } from "@/server/queries";
import { clientIp, rateLimit } from "@/server/rate-limit";

export const dynamic = "force-dynamic";

/**
 * Simple phase-1/2 story publishing endpoint.
 * The full business-dashboard upload UI + owner authorization lands in phase 3.
 */
export async function POST(request: NextRequest) {
  const limit = rateLimit(`stories:${clientIp(request)}`, 20, 600);
  if (!limit.ok) {
    return NextResponse.json(
      { error: "تعداد درخواست‌ها زیاد است." },
      { status: 429, headers: { "Retry-After": String(limit.retryAfterSeconds) } },
    );
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "بدنه درخواست نامعتبر است" }, { status: 400 });
  }

  const parsed = createStorySchema.safeParse(body);
  if (!parsed.success) return NextResponse.json(formatZodError(parsed.error), { status: 400 });

  if (!parsed.data.salonId && !parsed.data.salonSlug) {
    return NextResponse.json({ error: "شناسه یا اسلاگ کسب‌وکار الزامی است" }, { status: 400 });
  }

  try {
    const story = await createStory(parsed.data);
    if (!story) return NextResponse.json({ error: "کسب‌وکار پیدا نشد" }, { status: 404 });
    return NextResponse.json({ data: story }, { status: 201 });
  } catch (error) {
    console.error("POST /api/stories failed", error);
    return NextResponse.json({ error: "ثبت استوری ناموفق بود" }, { status: 500 });
  }
}
