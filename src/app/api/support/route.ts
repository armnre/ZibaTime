import { NextResponse, type NextRequest } from "next/server";
import { desc, eq } from "drizzle-orm";
import { z } from "zod";

import { db } from "@/db";
import { supportTickets } from "@/db/schema";
import { formatZodError } from "@/lib/validation";
import { getCurrentUser } from "@/server/auth/session";
import { addTicketMessage, getTicketThread } from "@/server/admin-service";
import { clientIp, rateLimit } from "@/server/rate-limit";

export const dynamic = "force-dynamic";

const createSchema = z.object({
  title: z.string().trim().min(5, "موضوع را کامل بنویسید").max(160),
  subject: z.enum(["booking", "payment", "cancel", "business", "report", "other"]),
  body: z.string().trim().min(5, "متن تیکت را کامل بنویسید").max(2000),
  salonId: z.coerce.number().int().positive().optional(),
  appointmentId: z.coerce.number().int().positive().optional(),
});

export async function GET() {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ data: [] });

  const tickets = await db
    .select()
    .from(supportTickets)
    .where(eq(supportTickets.userId, user.id))
    .orderBy(desc(supportTickets.lastMessageAt));

  const threads = await Promise.all(tickets.map((ticket) => getTicketThread(ticket.id)));
  return NextResponse.json({ data: threads.filter(Boolean) });
}

export async function POST(request: NextRequest) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "برای ثبت تیکت وارد شوید" }, { status: 401 });

  const limit = rateLimit(`ticket:${user.id}:${clientIp(request)}`, 8, 3600);
  if (!limit.ok) return NextResponse.json({ error: "تعداد تیکت‌های ارسالی زیاد است" }, { status: 429 });

  const parsed = createSchema.safeParse(await request.json().catch(() => ({})));
  if (!parsed.success) return NextResponse.json(formatZodError(parsed.error), { status: 400 });

  const [ticket] = await db
    .insert(supportTickets)
    .values({
      userId: user.id,
      title: parsed.data.title,
      subject: parsed.data.subject,
      salonId: parsed.data.salonId,
      appointmentId: parsed.data.appointmentId,
    })
    .returning();

  await addTicketMessage({ ticketId: ticket.id, senderId: user.id, body: parsed.data.body, isAdmin: false });
  return NextResponse.json({ ok: true, data: ticket }, { status: 201 });
}
