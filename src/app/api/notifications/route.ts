import { NextResponse } from "next/server";

import { getCurrentUser } from "@/server/auth/session";
import { countUnread, listNotifications, markAllRead } from "@/server/notifications";

export const dynamic = "force-dynamic";

export async function GET() {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ data: [], unread: 0 });

  const [data, unread] = await Promise.all([listNotifications(user.id), countUnread(user.id)]);
  return NextResponse.json({ data, unread });
}

export async function POST() {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "ابتدا وارد شوید" }, { status: 401 });

  await markAllRead(user.id);
  return NextResponse.json({ ok: true, unread: 0 });
}
