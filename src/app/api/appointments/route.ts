import { NextResponse, type NextRequest } from "next/server";

import { createAppointmentSchema, formatZodError } from "@/lib/validation";
import { getCurrentUser } from "@/server/auth/session";
import { createBooking, listCustomerAppointments } from "@/server/booking";
import { notifyUser } from "@/server/notifications";
import { clientIp, rateLimit } from "@/server/rate-limit";
import { formatJalali, formatToman } from "@/lib/utils";

export const dynamic = "force-dynamic";

export async function GET() {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "ابتدا وارد شوید" }, { status: 401 });

  const rows = await listCustomerAppointments(user.id);
  return NextResponse.json({ count: rows.length, data: rows });
}

export async function POST(request: NextRequest) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json(
      { error: "برای رزرو نوبت ابتدا وارد حساب کاربری شوید", code: "unauthorized" },
      { status: 401 },
    );
  }

  const limit = rateLimit(`booking:${user.id}:${clientIp(request)}`, 12, 300);
  if (!limit.ok) {
    return NextResponse.json(
      { error: "تعداد درخواست رزرو زیاد است. کمی بعد تلاش کنید." },
      { status: 429, headers: { "Retry-After": String(limit.retryAfterSeconds) } },
    );
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "بدنه درخواست نامعتبر است" }, { status: 400 });
  }

  const parsed = createAppointmentSchema.safeParse(body);
  if (!parsed.success) return NextResponse.json(formatZodError(parsed.error), { status: 400 });

  const result = await createBooking({
    salonId: parsed.data.salonId,
    serviceId: parsed.data.serviceId,
    staffId: parsed.data.staffId ?? null,
    startsAt: new Date(parsed.data.startsAt),
    customerId: user.id,
    note: parsed.data.note,
    couponCode: parsed.data.couponCode,
  });

  if (!result.ok) {
    const status = result.code === "conflict" ? 409 : result.code === "not_found" ? 404 : 400;
    return NextResponse.json({ error: result.error, code: result.code }, { status });
  }

  await notifyUser(user.id, "booking_created", {
    title: "رزرو شما ثبت شد و در انتظار پرداخت است",
    body: `${formatJalali(result.appointment.startsAt)} — مبلغ بیعانه ${formatToman(
      result.appointment.depositAmount,
    )}`,
    href: `/booking/${result.appointment.id}/confirmation`,
  });

  return NextResponse.json({ ok: true, data: result.appointment }, { status: 201 });
}
