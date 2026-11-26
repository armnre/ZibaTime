import type { Metadata } from "next";
import Link from "next/link";
import { ScrollText } from "lucide-react";

import { EmptyState, Panel, PaginationBar } from "@/components/ui/panel";
import { requireAdmin } from "@/server/admin";
import { adminListAuditLogs } from "@/server/admin-service";
import { AUDIT_ACTIONS } from "@/server/audit";
import { formatJalali, toFa } from "@/lib/utils";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Audit Log", robots: { index: false, follow: false } };

const ACTION_LABELS: Record<string, string> = {
  salon_status_change: "تغییر وضعیت سالن",
  user_role_change: "تغییر نقش کاربر",
  user_status_change: "فعال/غیرفعال‌سازی کاربر",
  payment_status_change: "تغییر وضعیت پرداخت",
  withdrawal_decision: "تأیید/رد برداشت",
  content_moderation: "حذف محتوا",
  coupon_moderation: "تغییر کوپن",
  ticket_update: "به‌روزرسانی تیکت",
  booking_status_change: "تغییر وضعیت رزرو",
};

export default async function AdminAuditPage({
  searchParams,
}: {
  searchParams: Promise<{ action?: string; page?: string }>;
}) {
  await requireAdmin();
  const params = await searchParams;
  const action = params.action ?? "all";
  const page = Math.max(1, Number(params.page ?? 1) || 1);
  const data = await adminListAuditLogs({ action, page });

  const withParams = (updates: Record<string, string | null>) => {
    const query = new URLSearchParams();
    const merged = { action, ...updates };
    for (const [key, value] of Object.entries(merged)) if (value) query.set(key, value);
    return `/admin/audit?${query.toString()}`;
  };

  return (
    <Panel
      title="گزارش حسابرسی (Audit Log)"
      description="ثبت تغییرناپذیر عملیات حساس: وضعیت سالن، نقش کاربر، تسویه، حذف محتوا و تیکت‌ها"
      icon={<ScrollText className="size-4" aria-hidden />}
      action={<span className="text-[11px] text-muted">{toFa(data.total)} رکورد</span>}
    >
      <div className="mb-4 flex flex-wrap gap-1.5">
        <Link href={withParams({ action: "all", page: null })} className={action === "all" ? "rounded-full bg-secondary-soft px-3 py-1 text-[11px] text-primary" : "rounded-full border border-line px-3 py-1 text-[11px] text-muted hover:border-primary"}>
          همه
        </Link>
        {AUDIT_ACTIONS.map((item) => (
          <Link key={item} href={withParams({ action: item, page: null })} className={action === item ? "rounded-full bg-secondary-soft px-3 py-1 text-[11px] text-primary" : "rounded-full border border-line px-3 py-1 text-[11px] text-muted hover:border-primary"}>
            {ACTION_LABELS[item] ?? item}
          </Link>
        ))}
      </div>

      {data.items.length === 0 ? (
        <EmptyState icon={<ScrollText className="size-5" aria-hidden />} title="رکوردی ثبت نشده است" description="با انجام اولین عملیات حساس، اینجا لاگ می‌شود." />
      ) : (
        <>
          <ul className="divide-y divide-line/70 overflow-hidden rounded-2xl border border-line text-[12px]">
            {data.items.map((log) => (
              <li key={log.id} className="p-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <p className="font-medium text-ink">
                    {ACTION_LABELS[log.action] ?? log.action}
                    <span className="mr-2 text-[11px] text-muted">{log.entityType} #{log.entityId}</span>
                  </p>
                  <p className="text-[11px] text-muted">
                    {log.actorName ?? "سیستم"} · {formatJalali(log.createdAt)} {log.ip ? `· ${log.ip}` : ""}
                  </p>
                </div>
                <div className="mt-2 grid gap-2 sm:grid-cols-2">
                  <pre className="overflow-x-auto rounded-xl bg-cream p-2 text-[10px] leading-5 text-muted" dir="ltr">
                    before: {JSON.stringify(log.before ?? null)}
                  </pre>
                  <pre className="overflow-x-auto rounded-xl bg-secondary-soft p-2 text-[10px] leading-5 text-accent" dir="ltr">
                    after: {JSON.stringify(log.after ?? null)}
                  </pre>
                </div>
              </li>
            ))}
          </ul>
          <PaginationBar page={data.page} pageCount={data.pageCount} buildHref={(target) => withParams({ page: String(target) })} label="صفحه‌بندی لاگ" />
        </>
      )}
    </Panel>
  );
}
