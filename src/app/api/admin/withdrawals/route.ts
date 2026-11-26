import { NextResponse, type NextRequest } from "next/server";
import { z } from "zod";

import { formatZodError } from "@/lib/validation";
import { requireAdmin } from "@/server/admin";
import { adminListWithdrawals, decideWithdrawal } from "@/server/admin-service";
import { writeAudit } from "@/server/audit";
import { clientIp } from "@/server/rate-limit";
import { notifyUser } from "@/server/notifications";

export const dynamic = "force-dynamic";

const schema = z.object({
  requestId: z.coerce.number().int().positive(),
  decision: z.enum(["approve", "reject"]),
  note: z.string().trim().max(300).optional(),
});

export async function GET(request: NextRequest) {
  const admin = await guard();
  if (!admin) return NextResponse.json({ error: "دسترسی غیرمجاز" }, { status: 403 });
  const status = new URL(request.url).searchParams.get("status") ?? undefined;
  return NextResponse.json({ data: await adminListWithdrawals(status) });
}

export async function PATCH(request: NextRequest) {
  const admin = await guard();
  if (!admin) return NextResponse.json({ error: "دسترسی غیرمجاز" }, { status: 403 });

  const parsed = schema.safeParse(await request.json().catch(() => ({})));
  if (!parsed.success) return NextResponse.json(formatZodError(parsed.error), { status: 400 });

  const result = await decideWithdrawal({ ...parsed.data });
  if (result.before === null) return NextResponse.json({ error: "درخواست پیدا نشد" }, { status: 404 });

  await writeAudit({
    actorId: admin.id,
    actorName: admin.fullName,
    action: "withdrawal_decision",
    entityType: "withdrawal_request",
    entityId: parsed.data.requestId,
    before: { status: result.before },
    after: { status: result.after, note: parsed.data.note },
    ip: clientIp(request),
  });

  return NextResponse.json({ ok: true, ...result });
}

async function guard() {
  try {
    const { user } = await requireAdmin();
    return user;
  } catch {
    return null;
  }
}
