import { NextResponse, type NextRequest } from "next/server";
import { eq } from "drizzle-orm";
import { z } from "zod";

import { db } from "@/db";
import { users } from "@/db/schema";
import { formatZodError, updateProfileSchema } from "@/lib/validation";
import { getCurrentUser } from "@/server/auth/session";

export const dynamic = "force-dynamic";

const profileSchema = updateProfileSchema.extend({
  avatarUrl: z.string().trim().max(300).optional().or(z.literal("")),
});

export async function PATCH(request: NextRequest) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "ابتدا وارد شوید" }, { status: 401 });

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "بدنه درخواست نامعتبر است" }, { status: 400 });
  }
  const parsed = profileSchema.safeParse(body);
  if (!parsed.success) return NextResponse.json(formatZodError(parsed.error), { status: 400 });

  const [updated] = await db
    .update(users)
    .set({
      fullName: parsed.data.fullName,
      email: parsed.data.email ? parsed.data.email : null,
      avatarUrl: parsed.data.avatarUrl ? parsed.data.avatarUrl : user.avatarUrl,
    })
    .where(eq(users.id, user.id))
    .returning();

  return NextResponse.json({
    ok: true,
    user: {
      id: updated.id,
      fullName: updated.fullName,
      phone: updated.phone,
      email: updated.email,
      role: updated.role,
      avatarUrl: updated.avatarUrl,
    },
  });
}
