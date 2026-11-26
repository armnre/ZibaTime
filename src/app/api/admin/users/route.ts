import { NextResponse, type NextRequest } from "next/server";
import { z } from "zod";

import { formatZodError } from "@/lib/validation";
import { clientIp } from "@/server/rate-limit";
import { requireAdmin } from "@/server/admin";
import { adminListUsers, setUserActive, setUserRole } from "@/server/admin-service";
import { writeAudit } from "@/server/audit";

export const dynamic = "force-dynamic";

const schema = z.object({
  userId: z.coerce.number().int().positive(),
  role: z.enum(["customer", "business", "admin"]).optional(),
  isActive: z.boolean().optional(),
});

export async function GET(request: NextRequest) {
  if (!(await requireAdminSafe())) return NextResponse.json({ error: "دسترسی غیرمجاز" }, { status: 403 });
  const { searchParams } = new URL(request.url);
  return NextResponse.json({
    data: await adminListUsers({ role: searchParams.get("role") ?? undefined, q: searchParams.get("q") ?? undefined }),
  });
}

export async function PATCH(request: NextRequest) {
  const admin = await requireAdminSafe();
  if (!admin) return NextResponse.json({ error: "دسترسی غیرمجاز" }, { status: 403 });

  const parsed = schema.safeParse(await request.json().catch(() => ({})));
  if (!parsed.success) return NextResponse.json(formatZodError(parsed.error), { status: 400 });

  const result = parsed.data.role
    ? await setUserRole(parsed.data.userId, parsed.data.role)
    : parsed.data.isActive !== undefined
      ? await setUserActive(parsed.data.userId, parsed.data.isActive)
      : { before: null, after: null };

  if (result.before === null && result.after === null) {
    return NextResponse.json({ error: "هیچ تغییری مشخص نشده است" }, { status: 400 });
  }

  await writeAudit({
    actorId: admin.id,
    actorName: admin.fullName,
    action: parsed.data.role ? "user_role_change" : "user_status_change",
    entityType: "user",
    entityId: parsed.data.userId,
    before: parsed.data.role ? { role: result.before } : { isActive: result.before },
    after: parsed.data.role ? { role: result.after } : { isActive: result.after },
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
