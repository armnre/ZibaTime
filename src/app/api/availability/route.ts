import { NextResponse, type NextRequest } from "next/server";

import { availabilityQuerySchema, formatZodError } from "@/lib/validation";
import { getAvailability, releaseExpiredHolds } from "@/server/availability";

export const dynamic = "force-dynamic";

export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url);
  const parsed = availabilityQuerySchema.safeParse(Object.fromEntries(searchParams.entries()));
  if (!parsed.success) return NextResponse.json(formatZodError(parsed.error), { status: 400 });

  if (!parsed.data.salonId && !parsed.data.salonSlug) {
    return NextResponse.json({ error: "سالن مشخص نشده است" }, { status: 400 });
  }

  try {
    // lazily free slots held by unpaid bookings before computing availability
    await releaseExpiredHolds();

    const availability = await getAvailability({
      salonId: parsed.data.salonId,
      salonSlug: parsed.data.salonSlug,
      serviceId: parsed.data.serviceId,
      staffId: parsed.data.staffId ?? null,
      from: parsed.data.from ? new Date(parsed.data.from) : undefined,
      days: parsed.data.days ?? 14,
    });

    if (!availability) {
      return NextResponse.json({ error: "سالن یا خدمت یافت نشد" }, { status: 404 });
    }

    return NextResponse.json({ data: availability });
  } catch (error) {
    console.error("GET /api/availability failed", error);
    return NextResponse.json({ error: "خطا در محاسبه زمان‌های خالی" }, { status: 500 });
  }
}
