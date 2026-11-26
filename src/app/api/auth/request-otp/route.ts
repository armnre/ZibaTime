import { NextResponse, type NextRequest } from "next/server";

import { formatZodError, requestOtpSchema } from "@/lib/validation";
import { normalizePhone, requestOtp } from "@/server/auth/otp";
import { clientIp, rateLimit } from "@/server/rate-limit";

export const dynamic = "force-dynamic";

export async function POST(request: NextRequest) {
  const ip = clientIp(request);
  const ipLimit = rateLimit(`otp:ip:${ip}`, 8, 600);
  if (!ipLimit.ok) {
    return NextResponse.json(
      { error: "تعداد درخواست‌ها زیاد است. کمی بعد تلاش کنید." },
      { status: 429, headers: { "Retry-After": String(ipLimit.retryAfterSeconds) } },
    );
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "بدنه درخواست نامعتبر است" }, { status: 400 });
  }

  const parsed = requestOtpSchema.safeParse(body);
  if (!parsed.success) return NextResponse.json(formatZodError(parsed.error), { status: 400 });

  const phone = normalizePhone(parsed.data.phone);
  if (!phone) {
    return NextResponse.json({ error: "شماره موبایل باید با ۰۹ شروع شود" }, { status: 400 });
  }

  const phoneLimit = rateLimit(`otp:phone:${phone}`, 5, 900);
  if (!phoneLimit.ok) {
    return NextResponse.json(
      { error: "برای این شماره درخواست زیادی ثبت شده است." },
      { status: 429, headers: { "Retry-After": String(phoneLimit.retryAfterSeconds) } },
    );
  }

  const result = await requestOtp(phone);
  if (!result.ok) {
    return NextResponse.json(
      { error: result.error, retryAfterSeconds: result.retryAfterSeconds },
      { status: 429 },
    );
  }

  return NextResponse.json({
    ok: true,
    phone,
    expiresInSeconds: result.expiresInSeconds,
    devCode: result.devCode,
  });
}
