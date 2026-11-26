import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { asc, eq } from "drizzle-orm";
import { Scissors } from "lucide-react";

import { db } from "@/db";
import { services } from "@/db/schema";
import { ServicesManager } from "@/features/business/services-manager";
import { getBusinessContext } from "@/server/business";
import { getCategories } from "@/server/queries";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "مدیریت خدمات", robots: { index: false, follow: false } };

export default async function ServicesPage() {
  const context = await getBusinessContext();
  if (!context?.salon) redirect("/business");
  const [rows, categories] = await Promise.all([
    db.select().from(services).where(eq(services.salonId, context.salon.id)).orderBy(asc(services.sortOrder), asc(services.id)),
    getCategories(),
  ]);
  return (
    <section className="rounded-3xl border border-line bg-white p-6">
      <h1 className="mb-4 flex items-center gap-2 text-base font-bold text-ink">
        <span className="flex size-8 items-center justify-center rounded-full bg-secondary-soft text-primary"><Scissors className="size-4" aria-hidden /></span>
        مدیریت خدمات و قیمت‌ها
      </h1>
      <ServicesManager initial={rows} categories={categories.map((c) => ({ id: c.id, name: c.name }))} />
    </section>
  );
}
