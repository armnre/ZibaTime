import { NextResponse, type NextRequest } from "next/server";
import { z } from "zod";

import { formatZodError } from "@/lib/validation";
import { requireAdmin } from "@/server/admin";
import {
  adminDeleteStory,
  adminListCoupons,
  adminListStories,
  adminSetCouponActive,
} from "@/server/admin-service";
import { writeAudit } from "@/server/audit";
import { clientIp } from "@/server/rate-limit";

export const dynamic = "force-dynamic";

const schema = z.discriminatedUnion("kind", [
  z.object({ kind: z.literal("story"), id: z.coerce.number().int().positive() }),
  z.object({ kind: z.literal("coupon"), id: z.coerce.number().int().positive(), isActive: z.boolean() }),
]);

export async function GET() {
  const admin = await guard();
  if (!admin) return NextResponse.json({ error: "دسترسی غیرمجاز" }, { status: 403 });
  const [stories, coupons] = await Promise.all([adminListStories(), adminListCoupons()]);
  return NextResponse.json({ stories, coupons });
}

export async function PATCH(request: NextRequest) {
  const admin = await guard();
  if (!admin) return NextResponse.json({ error: "دسترسی غیرمجاز" }, { status: 403 });

  const parsed = schema.safeParse(await request.json().catch(() => ({})));
  if (!parsed.success) return NextResponse.json(formatZodError(parsed.error), { status: 400 });

  if (parsed.data.kind === "story") {
    const removed = await adminDeleteStory(parsed.data.id);
    await writeAudit({
      actorId: admin.id, actorName: admin.fullName, action: "content_moderation",
      entityType: "story", entityId: parsed.data.id,
      before: removed, after: { deleted: true }, ip: clientIp(request),
    });
    return NextResponse.json({ ok: true });
  }

  const result = await adminSetCouponActive(parsed.data.id, parsed.data.isActive);
  await writeAudit({
    actorId: admin.id, actorName: admin.fullName, action: "coupon_moderation",
    entityType: "coupon", entityId: parsed.data.id,
    before: { isActive: result.before }, after: { isActive: result.after }, ip: clientIp(request),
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
