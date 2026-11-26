import { NextResponse, type NextRequest } from "next/server";
import { z } from "zod";

import { formatZodError } from "@/lib/validation";
import { clientIp } from "@/server/rate-limit";
import { requireAdmin } from "@/server/admin";
import { adminListSalons, setSalonStatus } from "@/server/admin-service";
import { writeAudit } from "@/server/audit";

export const dynamic = "force-dynamic";

const schema = z.object({
  salonId: z.coerce.number().int().positive(),
  status: z.enum(["pending", "active", "suspended"]),
});

export async function GET(request: NextRequest) {
  if (!(await requireAdminSafe())) return NextResponse.json({ error: "دسترسی غیرمجاز" }, { status: 403 });
  const { searchParams } = new URL(request.url);
  return NextResponse.json({
    data: await adminListSalons({ status: searchParams.get("status") ?? undefined, q: searchParams.get("q") ?? undefined }),
  });
}

export async function PATCH(request: NextRequest) {
  const admin = await requireAdminSafe();
  if (!admin) return NextResponse.json({ error: "دسترسی غیرمجاز" }, { status: 403 });

  const parsed = schema.safeParse(await request.json().catch(() => ({})));
  if (!parsed.success) return NextResponse.json(formatZodError(parsed.error), { status: 400 });

  const result = await setSalonStatus(parsed.data);
  await writeAudit({
    actorId: admin.id,
    actorName: admin.fullName,
    action: "salon_status_change",
    entityType: "salon",
    entityId: parsed.data.salonId,
    before: { status: result.before },
    after: { status: result.after },
    ip: clientIp(request),
  });
  return NextResponse.json({ ok: true, ...result });
}

async function requireAdminSafe() {
  try {
    const { user } = await requireAdmin();
    return user;
  } catch {
    return null;
  }
}
