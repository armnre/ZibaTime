import { NextResponse } from "next/server";
import { desc, eq } from "drizzle-orm";

import { db } from "@/db";
import { appointments, payments, salons } from "@/db/schema";
import { getCurrentUser } from "@/server/auth/session";

export const dynamic = "force-dynamic";

export async function GET() {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "ابتدا وارد شوید" }, { status: 401 });

  const rows = await db
    .select({
      payment: payments,
      appointmentId: appointments.id,
      salonName: salons.name,
      salonSlug: salons.slug,
    })
    .from(payments)
    .leftJoin(appointments, eq(payments.appointmentId, appointments.id))
    .leftJoin(salons, eq(appointments.salonId, salons.id))
    .where(eq(payments.userId, user.id))
    .orderBy(desc(payments.createdAt))
    .limit(100);

  return NextResponse.json({ data: rows });
}
