import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { desc, eq } from "drizzle-orm";
import { Radio } from "lucide-react";

import { db } from "@/db";
import { stories } from "@/db/schema";
import { StoryManager } from "@/features/business/story-manager";
import { getBusinessContext } from "@/server/business";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "مدیریت استوری", robots: { index: false, follow: false } };

export default async function StoriesPage() {
  const context = await getBusinessContext();
  if (!context?.salon) redirect("/business");
  const rows = await db.select().from(stories).where(eq(stories.salonId, context.salon.id)).orderBy(desc(stories.createdAt)).limit(60);
  return (
    <section className="rounded-3xl border border-line bg-white p-6">
      <h1 className="flex items-center gap-2 text-base font-bold text-ink">
        <span className="flex size-8 items-center justify-center rounded-full bg-secondary-soft text-primary"><Radio className="size-4" aria-hidden /></span>
        استوری‌های کسب‌وکار
      </h1>
      <p className="mt-1 mb-5 text-[12px] leading-6 text-muted">استوری‌ها پس از پایان مدت انتخابی به‌صورت خودکار منقضی می‌شوند. دنبال‌کنندگان سالن هنگام انتشار، اعلان دریافت می‌کنند.</p>
      <StoryManager
        initial={rows.map((row) => ({ id: row.id, mediaUrl: row.mediaUrl, caption: row.caption, category: row.category, viewCount: row.viewCount, createdAt: row.createdAt.toISOString(), expiresAt: row.expiresAt.toISOString() }))}
        galleryImages={[context.salon.coverImage, ...(context.salon.gallery ?? [])]}
      />
    </section>
  );
}
