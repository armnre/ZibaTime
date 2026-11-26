import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { asc, eq } from "drizzle-orm";
import { UsersRound } from "lucide-react";

import { db } from "@/db";
import { staff } from "@/db/schema";
import { StaffManager } from "@/features/business/staff-manager";
import { getBusinessContext } from "@/server/business";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "مدیریت متخصص‌ها", robots: { index: false, follow: false } };

export default async function StaffPage() {
  const context = await getBusinessContext();
  if (!context?.salon) redirect("/business");
  const rows = await db.select().from(staff).where(eq(staff.salonId, context.salon.id)).orderBy(asc(staff.id));
  return (
    <section className="rounded-3xl border border-line bg-white p-6">
      <h1 className="mb-4 flex items-center gap-2 text-base font-bold text-ink">
        <span className="flex size-8 items-center justify-center rounded-full bg-secondary-soft text-primary"><UsersRound className="size-4" aria-hidden /></span>
        مدیریت متخصص‌ها و ساعات کاری
      </h1>
      <StaffManager initial={rows.map((row) => ({ ...row, workingHours: row.workingHours ?? [] }))} />
    </section>
  );
}
