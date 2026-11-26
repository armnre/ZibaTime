import { NextResponse, type NextRequest } from "next/server";

import { db } from "@/db";
import { newsletterSubscribers } from "@/db/schema";
import { formatZodError, newsletterSchema } from "@/lib/validation";
import { clientIp, rateLimit } from "@/server/rate-limit";

export const dynamic = "force-dynamic";

export async function POST(request: NextRequest) {
  const limit = rateLimit(`newsletter:${clientIp(request)}`, 6, 600);
  if (!limit.ok) {
    return NextResponse.json(
      { error: "درخواست‌های زیاد. کمی بعد تلاش کنید." },
      { status: 429, headers: { "Retry-After": String(limit.retryAfterSeconds) } },
    );
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "بدنه درخواست نامعتبر است" }, { status: 400 });
  }

  const parsed = newsletterSchema.safeParse(body);
  if (!parsed.success) return NextResponse.json(formatZodError(parsed.error), { status: 400 });

  const email = parsed.data.email.toLowerCase();
  const inserted = await db
    .insert(newsletterSubscribers)
    .values({ email })
    .onConflictDoNothing()
    .returning();

  return NextResponse.json(
    {
      ok: true,
      alreadySubscribed: inserted.length === 0,
      message: inserted.length === 0 ? "این ایمیل قبلاً ثبت شده بود" : "عضویت شما ثبت شد",
    },
    { status: inserted.length === 0 ? 200 : 201 },
  );
}
