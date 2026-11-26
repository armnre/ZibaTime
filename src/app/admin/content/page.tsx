import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { Radio, TicketPercent } from "lucide-react";

import { EmptyState, Panel } from "@/components/ui/panel";
import { AdminActionButton, AdminBadge } from "@/features/admin/admin-actions";
import { requireAdmin } from "@/server/admin";
import { adminListCoupons, adminListStories } from "@/server/admin-service";
import { formatJalali, formatToman, remainingTimeFa, STORY_CATEGORY_LABELS, toFa } from "@/lib/utils";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "مدیریت محتوا", robots: { index: false, follow: false } };

export default async function AdminContentPage() {
  await requireAdmin();
  const [stories, coupons] = await Promise.all([adminListStories(), adminListCoupons()]);

  return (
    <>
      <Panel title="استوری‌ها" description="حذف استوری نامناسب — حذف در Audit Log ثبت می‌شود." icon={<Radio className="size-4" aria-hidden />}>
        {stories.length === 0 ? (
          <EmptyState icon={<Radio className="size-5" aria-hidden />} title="استوری منتشر نشده است" />
        ) : (
          <ul className="grid grid-cols-2 gap-3 sm:grid-cols-4 lg:grid-cols-5">
            {stories.map(({ story, salonName, slug, live }) => {
              return (
                <li key={story.id} className="overflow-hidden rounded-2xl border border-line">
                  <div className="relative aspect-[9/12]">
                    <Image src={story.mediaUrl} alt={story.caption ?? "استوری"} fill sizes="160px" className="object-cover" />
                    <span className="absolute right-1.5 top-1.5 rounded-full bg-white/90 px-1.5 py-0.5 text-[9px] text-primary">{STORY_CATEGORY_LABELS[story.category]}</span>
                  </div>
                  <div className="p-2 text-[11px]">
                    <Link href={`/${slug}`} className="line-clamp-1 font-medium text-ink hover:text-primary">{salonName}</Link>
                    <p className="line-clamp-2 text-muted">{story.caption ?? "بدون کپشن"}</p>
                    <p className={live ? "text-success" : "text-muted"}>{live ? remainingTimeFa(new Date(story.expiresAt)) : "منقضی"}</p>
                    <div className="mt-1">
                      <AdminActionButton endpoint="/api/admin/content" body={{ kind: "story", id: story.id }} label="حذف" variant="danger" confirmLabel="استوری حذف شد" />
                    </div>
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </Panel>

      <Panel title="کوپن‌ها" description="فعال/غیرفعال‌سازی کوپن‌های سالن‌ها و کوپن‌های سراسری" icon={<TicketPercent className="size-4" aria-hidden />}>
        {coupons.length === 0 ? (
          <EmptyState icon={<TicketPercent className="size-5" aria-hidden />} title="کوپنی ساخته نشده است" />
        ) : (
          <ul className="divide-y divide-line/70 overflow-hidden rounded-2xl border border-line text-[12px]">
            {coupons.map(({ coupon, salonName }) => (
              <li key={coupon.id} className="flex flex-wrap items-center justify-between gap-3 p-4">
                <div>
                  <p className="font-bold text-primary" dir="ltr">{coupon.code}</p>
                  <p className="text-[11px] text-muted">
                    {salonName ?? "سراسری"} · {coupon.type === "percent" ? `${toFa(coupon.value)}٪` : formatToman(coupon.value)} · استفاده {toFa(coupon.usedCount)}
                    {coupon.expiresAt ? ` · تا ${formatJalali(coupon.expiresAt)}` : ""}
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <AdminBadge status={coupon.isActive ? "active" : "suspended"} />
                  <AdminActionButton
                    endpoint="/api/admin/content"
                    body={{ kind: "coupon", id: coupon.id, isActive: !coupon.isActive }}
                    label={coupon.isActive ? "غیرفعال" : "فعال"}
                    variant={coupon.isActive ? "outline" : "primary"}
                    confirmLabel="وضعیت کوپن تغییر کرد"
                  />
                </div>
              </li>
            ))}
          </ul>
        )}
      </Panel>
    </>
  );
}
