import type { MetadataRoute } from "next";
import { and, eq } from "drizzle-orm";

import { db } from "@/db";
import { salons } from "@/db/schema";

export const dynamic = "force-dynamic";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const base = (process.env.NEXT_PUBLIC_SITE_URL ?? "https://zibatime.com").replace(/\/$/, "");

  const staticRoutes: MetadataRoute.Sitemap = [
    { url: `${base}/`, changeFrequency: "daily", priority: 1 },
    { url: `${base}/search`, changeFrequency: "daily", priority: 0.9 },
    { url: `${base}/#categories`, changeFrequency: "weekly", priority: 0.6 },
    { url: `${base}/#districts`, changeFrequency: "weekly", priority: 0.5 },
    { url: `${base}/design-system`, changeFrequency: "yearly", priority: 0.2 },
  ];

  try {
    const rows = await db
      .select({ slug: salons.slug, createdAt: salons.createdAt })
      .from(salons)
      .where(and(eq(salons.status, "active")));

    return [
      ...staticRoutes,
      ...rows.map((row) => ({
        url: `${base}/${row.slug}`,
        lastModified: row.createdAt,
        changeFrequency: "daily" as const,
        priority: 0.8,
      })),
    ];
  } catch {
    return staticRoutes;
  }
}
