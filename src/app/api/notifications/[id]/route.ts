import { NextResponse } from "next/server";

import { getCurrentUser } from "@/server/auth/session";
import { markRead } from "@/server/notifications";

export const dynamic = "force-dynamic";

export async function POST(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "ابتدا وارد شوید" }, { status: 401 });
  const { id } = await params;
  await markRead(user.id, Number(id));
  return NextResponse.json({ ok: true });
}
