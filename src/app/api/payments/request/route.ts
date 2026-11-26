import { NextResponse, type NextRequest } from "next/server";
import { and, eq } from "drizzle-orm";

import { db } from "@/db";
import { appointments, payments } from "@/db/schema";
import { formatZodError, paymentRequestSchema } from "@/lib/validation";
import { getCurrentUser } from "@/server/auth/session";
import { getAppointmentDetail } from "@/server/booking";
import { holdDeadline } from "@/server/availability";
import { clientIp, rateLimit } from "@/server/rate-limit";
import { requestPayment } from "@/server/payments/zarinpal";

export const dynamic = "force-dynamic";

function siteUrl(request: NextRequest) {
  return (
    process.env.NEXT_PUBLIC_SITE_URL?.replace(/\/$/, "") ??
    new URL(request.url).origin
  );
}

export async function POST(request: NextRequest) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "ابتدا وارد شوید" }, { status: 401 });

  const limit = rateLimit(`pay:${user.id}:${clientIp(request)}`, 10, 300);
  if (!limit.ok) {
    return NextResponse.json(
      { error: "تعداد درخواست پرداخت زیاد است." },
      { status: 429, headers: { "Retry-After": String(limit.retryAfterSeconds) } },
    );
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "بدنه درخواست نامعتبر است" }, { status: 400 });
  }

  const parsed = paymentRequestSchema.safeParse(body);
  if (!parsed.success) return NextResponse.json(formatZodError(parsed.error), { status: 400 });

  const detail = await getAppointmentDetail(parsed.data.appointmentId);
  if (!detail || detail.appointment.customerId !== user.id) {
    return NextResponse.json({ error: "رزرو یافت نشد" }, { status: 404 });
  }
  if (detail.appointment.status === "cancelled") {
    return NextResponse.json({ error: "این رزرو لغو شده است" }, { status: 400 });
  }
  if (detail.appointment.paymentStatus !== "unpaid") {
    return NextResponse.json({ error: "بیعانه این رزرو قبلاً پرداخت شده است" }, { status: 400 });
  }

  const amount = detail.appointment.depositAmount || detail.appointment.totalPrice;
  const origin = siteUrl(request);

  const result = await requestPayment({
    amountToman: amount,
    description: `بیعانه رزرو ${detail.serviceName ?? "خدمت"} در ${detail.salonName}`,
    callbackUrl: `${origin}/api/payments/verify?appointmentId=${detail.appointment.id}`,
    mobile: detail.customerPhone ?? undefined,
    email: user.email ?? undefined,
  });

  if (!result.ok) {
    return NextResponse.json({ error: result.error }, { status: 502 });
  }

  // extend the slot hold while the customer is on the gateway
  await db
    .update(appointments)
    .set({ holdExpiresAt: holdDeadline() })
    .where(eq(appointments.id, detail.appointment.id));

  const [existing] = await db
    .select()
    .from(payments)
    .where(
      and(
        eq(payments.appointmentId, detail.appointment.id),
        eq(payments.refId, result.authority),
      ),
    )
    .limit(1);

  if (!existing) {
    await db.insert(payments).values({
      appointmentId: detail.appointment.id,
      userId: user.id,
      amount,
      gateway: "zarinpal",
      refId: result.authority,
      status: "unpaid",
    });
  }

  return NextResponse.json({
    ok: true,
    payUrl: result.payUrl,
    authority: result.authority,
    amount,
  });
}
