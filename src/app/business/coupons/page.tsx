import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { desc, eq } from "drizzle-orm";
import { TicketPercent } from "lucide-react";

import { db } from "@/db";
import { coupons } from "@/db/schema";
import { CouponManager } from "@/features/business/coupon-manager";
import { getBusinessContext } from "@/server/business";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "کوپن تخفیف", robots: { index: false, follow: false } };

export default async function CouponsPage() {
  const context = await getBusinessContext();
  if (!context?.salon) redirect("/business");
  const rows = await db.select().from(coupons).where(eq(coupons.salonId, context.salon.id)).orderBy(desc(coupons.createdAt));
  return (
    <section className="rounded-3xl border border-line bg-white p-6">
      <h1 className="mb-4 flex items-center gap-2 text-base font-bold text-ink">
        <span className="flex size-8 items-center justify-center rounded-full bg-secondary-soft text-primary"><TicketPercent className="size-4" aria-hidden /></span>
        کوپن‌های تخفیف سالن
      </h1>
      <CouponManager initial={rows.map((row) => ({ ...row, expiresAt: row.expiresAt ? row.expiresAt.toISOString() : null }))} />
    </section>
  );
}
