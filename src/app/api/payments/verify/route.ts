import { NextResponse, type NextRequest } from "next/server";
import { and, eq } from "drizzle-orm";

import { db } from "@/db";
import { appointments, payments } from "@/db/schema";
import { getAppointmentDetail } from "@/server/booking";
import { notifyUser } from "@/server/notifications";
import { verifyPayment } from "@/server/payments/zarinpal";
import { writeAudit } from "@/server/audit";
import { formatJalali, formatToman } from "@/lib/utils";

export const dynamic = "force-dynamic";

/** ZarinPal callback: /api/payments/verify?Authority=...&Status=OK&appointmentId=12 */
export async function GET(request: NextRequest) {
  const { searchParams, origin } = new URL(request.url);
  const authority = searchParams.get("Authority") ?? searchParams.get("authority") ?? "";
  const status = (searchParams.get("Status") ?? searchParams.get("status") ?? "").toUpperCase();
  const appointmentId = Number(searchParams.get("appointmentId"));

  const redirect = (query: string) =>
    NextResponse.redirect(
      `${origin}/booking/${Number.isFinite(appointmentId) ? appointmentId : 0}/confirmation?${query}`,
    );

  if (!Number.isInteger(appointmentId) || appointmentId <= 0) {
    return NextResponse.redirect(`${origin}/?payment=invalid`);
  }

  const detail = await getAppointmentDetail(appointmentId);
  if (!detail) return NextResponse.redirect(`${origin}/?payment=notfound`);

  if (status !== "OK" || !authority) {
    await db
      .update(payments)
      .set({ status: "failed" })
      .where(and(eq(payments.appointmentId, appointmentId), eq(payments.refId, authority)));
    if (detail.appointment.customerId) {
      await notifyUser(detail.appointment.customerId, "payment_failed", {
        title: "پرداخت بیعانه ناموفق بود",
        body: "رزرو شما هنوز نهایی نشده است. می‌توانید دوباره پرداخت کنید.",
        href: `/booking/${appointmentId}/confirmation`,
      });
    }
    return redirect("payment=cancelled");
  }

  // already verified (double callback) → just show the confirmation
  if (detail.appointment.paymentStatus !== "unpaid") {
    return redirect("payment=success");
  }

  const amount = detail.appointment.depositAmount || detail.appointment.totalPrice;
  const verification = await verifyPayment({ authority, amountToman: amount });

  if (!verification.ok) {
    await db
      .update(payments)
      .set({ status: "failed" })
      .where(and(eq(payments.appointmentId, appointmentId), eq(payments.refId, authority)));
    await writeAudit({
      action: "payment_status_change",
      entityType: "payment",
      entityId: authority,
      before: { status: "unpaid" },
      after: { status: "failed", appointmentId },
    });
    return redirect(`payment=failed&message=${encodeURIComponent(verification.error)}`);
  }

  await db.transaction(async (tx) => {
    await tx
      .update(appointments)
      .set({ status: "confirmed", paymentStatus: "deposit_paid", holdExpiresAt: null })
      .where(eq(appointments.id, appointmentId));

    const [existing] = await tx
      .select()
      .from(payments)
      .where(and(eq(payments.appointmentId, appointmentId), eq(payments.refId, authority)))
      .limit(1);

    if (existing) {
      await tx
        .update(payments)
        .set({ status: "deposit_paid", refId: verification.refId })
        .where(eq(payments.id, existing.id));
    } else {
      await tx.insert(payments).values({
        appointmentId,
        userId: detail.appointment.customerId,
        amount,
        gateway: "zarinpal",
        refId: verification.refId,
        status: "deposit_paid",
      });
    }
  });

  await writeAudit({
    action: "payment_status_change",
    entityType: "payment",
    entityId: verification.refId,
    before: { status: "unpaid" },
    after: { status: "deposit_paid", amount, appointmentId },
  });

  if (detail.appointment.customerId) {
    await notifyUser(detail.appointment.customerId, "booking_confirmed", {
      title: "رزرو شما تأیید شد ✅",
      body: `${detail.salonName} — ${formatJalali(detail.appointment.startsAt)} — بیعانه ${formatToman(amount)} پرداخت شد.`,
      href: `/booking/${appointmentId}/confirmation`,
    });
  }

  return redirect(`payment=success&ref=${encodeURIComponent(verification.refId)}`);
}
