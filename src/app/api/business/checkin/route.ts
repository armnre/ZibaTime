import { NextResponse, type NextRequest } from "next/server";

import { checkinSchema, formatZodError } from "@/lib/validation";
import { findAppointmentByCode, getAppointmentDetail } from "@/server/booking";
import { readJson, withBusiness } from "@/server/business-api";

export const dynamic = "force-dynamic";

export async function POST(request: NextRequest) {
  return withBusiness(request, async ({ salon }) => {
    const parsed = checkinSchema.safeParse(await readJson(request));
    if (!parsed.success) return NextResponse.json(formatZodError(parsed.error), { status: 400 });
    const appointment = await findAppointmentByCode(salon.id, parsed.data.code);
    if (!appointment) return NextResponse.json({ error: "نوبتی با این کد در این سالن پیدا نشد" }, { status: 404 });
    const detail = await getAppointmentDetail(appointment.id);
    return NextResponse.json({ data: detail });
  });
}
