import { NextResponse, type NextRequest } from "next/server";
import { mkdir, writeFile } from "node:fs/promises";
import path from "node:path";
import { randomBytes } from "node:crypto";
import { and, desc, eq } from "drizzle-orm";
import sharp from "sharp";

import { db } from "@/db";
import { follows, stories } from "@/db/schema";
import { businessStorySchema, formatZodError } from "@/lib/validation";
import { readJson, withBusiness } from "@/server/business-api";
import { notifyUser } from "@/server/notifications";
import { createStory } from "@/server/queries";

export const dynamic = "force-dynamic";

const MAX_UPLOAD = 6 * 1024 * 1024;

export async function GET(request: NextRequest) {
  return withBusiness(request, async ({ salon }) => {
    const rows = await db.select().from(stories).where(eq(stories.salonId, salon.id)).orderBy(desc(stories.createdAt)).limit(60);
    return NextResponse.json({ data: rows, now: new Date().toISOString() });
  });
}

/** Multipart (file + fields) or JSON (mediaUrl + fields). */
export async function POST(request: NextRequest) {
  return withBusiness(request, async ({ salon, user }) => {
    let payload: Record<string, unknown> = {};
    const contentType = request.headers.get("content-type") ?? "";

    if (contentType.includes("multipart/form-data")) {
      const form = await request.formData();
      for (const [key, value] of form.entries()) {
        if (typeof value === "string") payload[key] = value;
      }
      const file = form.get("file");
      if (file instanceof File && file.size > 0) {
        if (file.size > MAX_UPLOAD) return NextResponse.json({ error: "حجم فایل حداکثر ۶ مگابایت است" }, { status: 400 });
        if (!file.type.startsWith("image/")) return NextResponse.json({ error: "فقط تصویر پشتیبانی می‌شود" }, { status: 400 });
        const buffer = Buffer.from(await file.arrayBuffer());
        const dir = path.join(process.cwd(), "public", "uploads", "stories");
        await mkdir(dir, { recursive: true });
        const name = `${salon.slug}-${Date.now()}-${randomBytes(3).toString("hex")}.webp`;
        await sharp(buffer).rotate().resize({ width: 1080, height: 1920, fit: "inside", withoutEnlargement: true }).webp({ quality: 78 }).toFile(path.join(dir, name));
        payload.mediaUrl = `/uploads/stories/${name}`;
        payload.mediaType = "image";
      }
    } else {
      payload = (await readJson(request)) as Record<string, unknown>;
    }

    const parsed = businessStorySchema.safeParse(payload);
    if (!parsed.success) return NextResponse.json(formatZodError(parsed.error), { status: 400 });

    const story = await createStory({
      salonId: salon.id,
      mediaUrl: parsed.data.mediaUrl,
      mediaType: parsed.data.mediaType ?? "image",
      caption: parsed.data.caption || undefined,
      category: parsed.data.category,
      ctaLabel: parsed.data.ctaLabel || undefined,
      ctaHref: parsed.data.ctaHref || `/${salon.slug}`,
      lifetimeHours: parsed.data.lifetimeHours ?? 24,
    });
    if (!story) return NextResponse.json({ error: "ثبت استوری ناموفق بود" }, { status: 500 });

    // followers get notified about new stories (in-app only)
    const followers = await db.select({ userId: follows.userId }).from(follows).where(eq(follows.salonId, salon.id));
    await Promise.all(
      followers
        .filter((row) => row.userId !== user.id)
        .map((row) =>
          notifyUser(row.userId, "story_published", {
            title: `${salon.name} استوری جدید منتشر کرد`,
            body: parsed.data.caption || undefined,
            href: `/${salon.slug}`,
          }),
        ),
    );

    return NextResponse.json({ ok: true, data: story }, { status: 201 });
  });
}

export async function DELETE(request: NextRequest) {
  return withBusiness(request, async ({ salon }) => {
    const id = Number(new URL(request.url).searchParams.get("id"));
    if (!Number.isInteger(id)) return NextResponse.json({ error: "شناسه نامعتبر" }, { status: 400 });
    // expire immediately instead of hard delete (keeps analytics)
    const [updated] = await db.update(stories).set({ expiresAt: new Date() }).where(and(eq(stories.id, id), eq(stories.salonId, salon.id))).returning();
    if (!updated) return NextResponse.json({ error: "استوری پیدا نشد" }, { status: 404 });
    return NextResponse.json({ ok: true });
  });
}
