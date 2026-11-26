import { NextResponse, type NextRequest } from "next/server";

import { formatZodError, verifyOtpSchema } from "@/lib/validation";
import { normalizePhone, verifyOtp } from "@/server/auth/otp";
import { buildSessionCookie } from "@/server/auth/session";
import { notifyUser } from "@/server/notifications";
import { clientIp, rateLimit } from "@/server/rate-limit";

export const dynamic = "force-dynamic";

export async function POST(request: NextRequest) {
  const limit = rateLimit(`otp-verify:${clientIp(request)}`, 15, 600);
  if (!limit.ok) {
    return NextResponse.json(
      { error: "تعداد تلاش‌ها زیاد است. کمی بعد تلاش کنید." },
      { status: 429, headers: { "Retry-After": String(limit.retryAfterSeconds) } },
    );
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "بدنه درخواست نامعتبر است" }, { status: 400 });
  }

  const parsed = verifyOtpSchema.safeParse(body);
  if (!parsed.success) return NextResponse.json(formatZodError(parsed.error), { status: 400 });

  const phone = normalizePhone(parsed.data.phone);
  if (!phone) return NextResponse.json({ error: "شماره موبایل نامعتبر است" }, { status: 400 });

  const result = await verifyOtp(phone, parsed.data.code);
  if (!result.ok) return NextResponse.json({ error: result.error }, { status: 400 });

  if (result.isNewUser) {
    await notifyUser(result.user.id, "system", {
      title: "به زیبا تایم خوش آمدید 🌸",
      body: "حساب شما ساخته شد. حالا می‌توانید نوبت رزرو کنید.",
      href: "/",
    });
  }

  const cookie = buildSessionCookie(result.user);
  const response = NextResponse.json({
    ok: true,
    isNewUser: result.isNewUser,
    user: {
      id: result.user.id,
      fullName: result.user.fullName,
      phone: result.user.phone,
      email: result.user.email,
      role: result.user.role,
      avatarUrl: result.user.avatarUrl,
    },
  });
  response.cookies.set(cookie.name, cookie.value, cookie.options);
  return response;
}
