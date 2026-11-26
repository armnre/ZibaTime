import { NextResponse, type NextRequest } from "next/server";

import { createReviewSchema, formatZodError } from "@/lib/validation";
import { getCurrentUser } from "@/server/auth/session";
import { clientIp, rateLimit } from "@/server/rate-limit";
import { createReview, listReviewableAppointments, listSalonReviews } from "@/server/reviews";

export const dynamic = "force-dynamic";

export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url);
  const salonId = Number(searchParams.get("salonId"));
  if (Number.isInteger(salonId) && salonId > 0) {
    const page = Math.max(1, Number(searchParams.get("page") ?? 1) || 1);
    return NextResponse.json(await listSalonReviews(salonId, page));
  }

  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "ابتدا وارد شوید" }, { status: 401 });
  return NextResponse.json({ data: await listReviewableAppointments(user.id) });
}

export async function POST(request: NextRequest) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "ابتدا وارد شوید" }, { status: 401 });

  const limit = rateLimit(`review:${user.id}:${clientIp(request)}`, 10, 600);
  if (!limit.ok) return NextResponse.json({ error: "تعداد درخواست زیاد است" }, { status: 429 });

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "بدنه درخواست نامعتبر است" }, { status: 400 });
  }
  const parsed = createReviewSchema.safeParse(body);
  if (!parsed.success) return NextResponse.json(formatZodError(parsed.error), { status: 400 });

  const result = await createReview({ userId: user.id, ...parsed.data });
  if (!result.ok) return NextResponse.json({ error: result.error }, { status: 400 });
  return NextResponse.json({ ok: true, reviewId: result.reviewId }, { status: 201 });
}
