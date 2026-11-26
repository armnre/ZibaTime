import { getCurrentUser } from "@/server/auth/session";
import { buildIcs, getAppointmentDetail } from "@/server/booking";

export const dynamic = "force-dynamic";

export async function GET(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  const user = await getCurrentUser();
  if (!user) return new Response("unauthorized", { status: 401 });

  const { id } = await params;
  const detail = await getAppointmentDetail(Number(id));
  if (!detail || detail.appointment.customerId !== user.id) {
    return new Response("not found", { status: 404 });
  }

  return new Response(buildIcs(detail), {
    headers: {
      "Content-Type": "text/calendar; charset=utf-8",
      "Content-Disposition": `attachment; filename="zibatime-booking-${detail.appointment.id}.ics"`,
    },
  });
}
