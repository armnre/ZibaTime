import { NextResponse, type NextRequest } from "next/server";

import { cancelAppointmentSchema, formatZodError } from "@/lib/validation";
import { getCurrentUser } from "@/server/auth/session";
import { cancelBooking, getAppointmentDetail } from "@/server/booking";
import { writeAudit } from "@/server/audit";
import { clientIp } from "@/server/rate-limit";

export const dynamic = "force-dynamic";

export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "ابتدا وارد شوید" }, { status: 401 });

  const { id } = await params;
  const appointmentId = Number(id);
  if (!Number.isInteger(appointmentId) || appointmentId <= 0) {
    return NextResponse.json({ error: "شناسه رزرو نامعتبر است" }, { status: 400 });
  }

  let body: unknown = {};
  try {
    body = await request.json();
  } catch {
    body = {};
  }

  const parsed = cancelAppointmentSchema.safeParse(body);
  if (!parsed.success) return NextResponse.json(formatZodError(parsed.error), { status: 400 });

  const before = await getAppointmentDetail(appointmentId);
  const result = await cancelBooking(appointmentId, user.id, parsed.data.reason);
  if (!result.ok) return NextResponse.json({ error: result.error }, { status: 400 });
  await writeAudit({
    actorId: user.id,
    actorName: user.fullName,
    action: "booking_status_change",
    entityType: "appointment",
    entityId: appointmentId,
    before: { status: before?.appointment.status ?? null },
    after: { status: "cancelled", refunded: result.refunded, refundAmount: result.refundAmount },
    ip: clientIp(request),
  });

  return NextResponse.json({
    ok: true,
    refunded: result.refunded,
    refundAmount: result.refundAmount,
  });
}
