import type { Metadata } from "next";
import Link from "next/link";
import { Building2, Search } from "lucide-react";

import { EmptyState, Panel } from "@/components/ui/panel";
import { AdminBadge, AdminActionButton } from "@/features/admin/admin-actions";
import { requireAdmin } from "@/server/admin";
import { adminListSalons } from "@/server/admin-service";
import { formatJalali, toFa } from "@/lib/utils";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "مدیریت کسب‌وکارها", robots: { index: false, follow: false } };

const FILTERS = ["all", "pending", "active", "suspended"] as const;

export default async function AdminSalonsPage({
  searchParams,
}: {
  searchParams: Promise<{ status?: string; q?: string }>;
}) {
  await requireAdmin();
  const params = await searchParams;
  const status = params.status ?? "all";
  const q = params.q ?? "";
  const rows = await adminListSalons({ status, q: q || undefined });

  const withParams = (updates: Record<string, string | null>) => {
    const query = new URLSearchParams();
    const merged = { status, q, ...updates };
    for (const [key, value] of Object.entries(merged)) if (value) query.set(key, value);
    return `/admin/salons?${query.toString()}`;
  };

  return (
    <Panel
      title="مدیریت کسب‌وکارها"
      description="تأیید سالن‌های در انتظار، تعلیق متخلفان و بازگشت به وضعیت فعال"
      icon={<Building2 className="size-4" aria-hidden />}
      action={<span className="text-[11px] text-muted">{toFa(rows.length)} سالن</span>}
    >
      <form action="/admin/salons" className="mb-4 flex items-center gap-2 rounded-2xl border border-line p-2">
        <Search className="mr-2 size-4 text-primary" aria-hidden />
        <input name="q" defaultValue={q} placeholder="نام سالن، اسلاگ یا شهر…" aria-label="جست‌وجوی سالن" className="h-9 w-full bg-transparent text-[13px] outline-none" />
        <input type="hidden" name="status" value={status} />
        <button type="submit" className="h-9 rounded-full bg-primary px-4 text-[12px] text-white">جست‌وجو</button>
      </form>

      <div className="mb-4 flex flex-wrap gap-1.5">
        {FILTERS.map((filter) => (
          <Link
            key={filter}
            href={withParams({ status: filter === "all" ? null : filter })}
            className={status === filter ? "rounded-full bg-secondary-soft px-3 py-1 text-[11px] text-primary" : "rounded-full border border-line px-3 py-1 text-[11px] text-muted hover:border-primary"}
          >
            {filter === "all" ? "همه" : filter === "pending" ? "در انتظار" : filter === "active" ? "فعال" : "تعلیق"}
          </Link>
        ))}
      </div>

      {rows.length === 0 ? (
        <EmptyState icon={<Building2 className="size-5" aria-hidden />} title="سالنی با این فیلتر پیدا نشد" description="فیلتر وضعیت را تغییر دهید یا عبارت دیگری جست‌وجو کنید." />
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full min-w-[760px] text-right text-[12px]">
            <thead className="text-muted">
              <tr className="border-b border-line">
                <th className="py-2 font-medium">سالن</th>
                <th className="py-2 font-medium">مالک</th>
                <th className="py-2 font-medium">خدمات</th>
                <th className="py-2 font-medium">رزرو</th>
                <th className="py-2 font-medium">ثبت</th>
                <th className="py-2 font-medium">وضعیت</th>
                <th className="py-2 font-medium">عملیات</th>
              </tr>
            </thead>
            <tbody>
              {rows.map(({ salon, ownerName, ownerPhone, serviceCount, bookingCount }) => (
                <tr key={salon.id} className="border-b border-line/60">
                  <td className="py-3">
                    <Link href={`/${salon.slug}`} className="font-medium text-ink hover:text-primary">{salon.name}</Link>
                    <p className="text-[11px] text-muted">{salon.city}، {salon.district}</p>
                  </td>
                  <td className="py-3 text-muted">
                    {ownerName ?? "—"}
                    <p className="text-[10px]">{ownerPhone ? toFa(ownerPhone) : ""}</p>
                  </td>
                  <td className="py-3">{toFa(serviceCount)}</td>
                  <td className="py-3">{toFa(bookingCount)}</td>
                  <td className="py-3 text-muted">{formatJalali(salon.createdAt)}</td>
                  <td className="py-3"><AdminBadge status={salon.status} /></td>
                  <td className="py-3">
                    <div className="flex flex-wrap gap-1">
                      {salon.status !== "active" ? (
                        <AdminActionButton endpoint="/api/admin/salons" body={{ salonId: salon.id, status: "active" }} label="تأیید" variant="primary" confirmLabel="سالن فعال شد" />
                      ) : null}
                      {salon.status !== "suspended" ? (
                        <AdminActionButton endpoint="/api/admin/salons" body={{ salonId: salon.id, status: "suspended" }} label="تعلیق" variant="danger" confirmLabel="سالن تعلیق شد" />
                      ) : null}
                      {salon.status !== "pending" ? (
                        <AdminActionButton endpoint="/api/admin/salons" body={{ salonId: salon.id, status: "pending" }} label="در انتظار" variant="outline" confirmLabel="به حالت انتظار رفت" />
                      ) : null}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </Panel>
  );
}
