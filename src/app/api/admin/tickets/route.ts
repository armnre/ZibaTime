import { NextResponse, type NextRequest } from "next/server";
import { z } from "zod";

import { formatZodError } from "@/lib/validation";
import { requireAdmin } from "@/server/admin";
import {
  addTicketMessage,
  adminListTickets,
  getTicketThread,
  setTicketStatus,
} from "@/server/admin-service";
import { writeAudit } from "@/server/audit";
import { clientIp } from "@/server/rate-limit";

export const dynamic = "force-dynamic";

const patchSchema = z.object({
  ticketId: z.coerce.number().int().positive(),
  status: z.enum(["open", "in_progress", "resolved", "closed"]).optional(),
  reply: z.string().trim().min(1, "متن پاسخ را وارد کنید").max(2000).optional(),
});

export async function GET(request: NextRequest) {
  const admin = await guard();
  if (!admin) return NextResponse.json({ error: "دسترسی غیرمجاز" }, { status: 403 });
  const { searchParams } = new URL(request.url);
  const id = Number(searchParams.get("id"));
  if (Number.isInteger(id) && id > 0) {
    const thread = await getTicketThread(id);
    if (!thread) return NextResponse.json({ error: "تیکت پیدا نشد" }, { status: 404 });
    return NextResponse.json({ data: thread });
  }
  return NextResponse.json(await adminListTickets(searchParams.get("status") ?? undefined));
}

export async function PATCH(request: NextRequest) {
  const admin = await guard();
  if (!admin) return NextResponse.json({ error: "دسترسی غیرمجاز" }, { status: 403 });

  const parsed = patchSchema.safeParse(await request.json().catch(() => ({})));
  if (!parsed.success) return NextResponse.json(formatZodError(parsed.error), { status: 400 });
  if (!parsed.data.status && !parsed.data.reply) {
    return NextResponse.json({ error: "وضعیت یا پاسخ را مشخص کنید" }, { status: 400 });
  }

  let result: { before: string | null; after: string | null } | null = null;
  if (parsed.data.reply) {
    await addTicketMessage({
      ticketId: parsed.data.ticketId,
      senderId: admin.id,
      body: parsed.data.reply,
      isAdmin: true,
    });
  }
  if (parsed.data.status) {
    result = await setTicketStatus(parsed.data.ticketId, parsed.data.status);
  }

  await writeAudit({
    actorId: admin.id,
    actorName: admin.fullName,
    action: "ticket_update",
    entityType: "support_ticket",
    entityId: parsed.data.ticketId,
    before: result ? { status: result.before } : null,
    after: result ? { status: result.after } : { replied: true },
    ip: clientIp(request),
  });

  return NextResponse.json({ ok: true, data: await getTicketThread(parsed.data.ticketId) });
}

async function guard() {
  try {
    const { user } = await requireAdmin();
    return user;
  } catch {
    return null;
  }
}
