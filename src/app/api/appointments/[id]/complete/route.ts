import { NextResponse } from "next/server";

import { getCurrentUser } from "@/server/auth/session";
import { completeAppointment, getAppointmentDetail } from "@/server/booking";
import { canManageSalon } from "@/server/business";
import { writeAudit } from "@/server/audit";
import { clientIp } from "@/server/rate-limit";

export const dynamic = "force-dynamic";

export async function POST(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "ابتدا وارد شوید" }, { status: 401 });
  const { id } = await params;
  const detail = await getAppointmentDetail(Number(id));
  if (!detail) return NextResponse.json({ error: "نوبت پیدا نشد" }, { status: 404 });
  if (!(await canManageSalon(user, detail.appointment.salonId))) {
    return NextResponse.json({ error: "فقط صاحب همین سالن می‌تواند خدمت را تکمیل کند" }, { status: 403 });
  }
  const result = await completeAppointment(detail.appointment.id, detail.appointment.salonId);
  if (!result.ok) return NextResponse.json({ error: result.error }, { status: 400 });
  await writeAudit({
    actorId: user.id,
    actorName: user.fullName,
    action: "booking_status_change",
    entityType: "appointment",
    entityId: detail.appointment.id,
    before: { status: detail.appointment.status },
    after: { status: result.appointment.status, earning: result.appointment.totalPrice - result.appointment.discountAmount },
    ip: clientIp(_request),
  });
  return NextResponse.json({ ok: true, data: result.appointment });
}
