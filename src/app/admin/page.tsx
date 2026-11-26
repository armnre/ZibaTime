import type { Metadata } from "next";
import { Suspense } from "react";
import { BarChart3, Building2, CreditCard, Star, Users } from "lucide-react";

import { ChartSkeleton, TableSkeleton } from "@/components/ui/table-skeleton";
import { EmptyState, Panel, StatCard } from "@/components/ui/panel";
import { AdminBadge, AdminShieldNote } from "@/features/admin/admin-actions";
import { getPlatformStats } from "@/server/admin-service";
import { formatJalali, formatToman, toFa } from "@/lib/utils";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "داشبورد مدیریت", robots: { index: false, follow: false } };

export default function AdminDashboardPage() {
  const statsPromise = getPlatformStats();

  return (
    <>
      <Suspense fallback={<ChartSkeleton />}>
        <StatsBoard promise={statsPromise} />
      </Suspense>
      <Suspense fallback={<ChartSkeleton />}>
        <TrendChart promise={statsPromise} />
      </Suspense>
      <Suspense fallback={<TableSkeleton rows={6} cols={5} />}>
        <TopSalons promise={statsPromise} />
      </Suspense>
    </>
  );
}

type Stats = Awaited<ReturnType<typeof getPlatformStats>>;

async function StatsBoard({ promise }: { promise: Promise<Stats> }) {
  const stats = await promise;
  return (
    <section className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
      <StatCard label="کل رزروها" value={toFa(stats.counts.appointments)} hint={`${toFa(stats.counts.reviews)} نظر ثبت‌شده`} icon={<BarChart3 className="size-4" aria-hidden />} />
      <StatCard label="درآمد پلتفرم (کارمزد)" value={formatToman(stats.money.platformFee)} hint={`گردش مالی ${formatToman(stats.money.grossVolume)}`} icon={<CreditCard className="size-4" aria-hidden />} tone="primary" />
      <StatCard label="کاربران" value={toFa(stats.counts.users)} hint={`${toFa(stats.counts.customers)} مشتری · ${toFa(stats.counts.businesses)} کسب‌وکار`} icon={<Users className="size-4" aria-hidden />} />
      <StatCard label="سالن‌ها" value={toFa(stats.counts.salons)} hint={`${toFa(stats.counts.pendingSalons)} در انتظار تأیید`} icon={<Building2 className="size-4" aria-hidden />} />
    </section>
  );
}

async function TrendChart({ promise }: { promise: Promise<Stats> }) {
  const stats = await promise;
  const max = Math.max(1, ...stats.daily.map((day) => day.bookings));

  return (
    <Panel title="روند رزرو ۳۰ روز اخیر" description="تعداد نوبت تأییدشده و درآمد تکمیل‌شده در هر روز" icon={<BarChart3 className="size-4" aria-hidden />} action={<AdminShieldNote />}>
      {stats.daily.length === 0 ? (
        <EmptyState icon={<BarChart3 className="size-5" aria-hidden />} title="داده‌ای برای نمایش نیست" description="با ثبت اولین رزروها نمودار روند شکل می‌گیرد." />
      ) : (
        <>
          <div className="flex h-36 items-end gap-1" role="img" aria-label="نمودار روند رزرو ۳۰ روز اخیر">
            {stats.daily.map((day) => (
              <div key={day.day} className="group relative flex-1">
                <div className="w-full rounded-t-md bg-gradient-to-t from-primary to-secondary transition-opacity group-hover:opacity-80" style={{ height: `${Math.max(6, (day.bookings / max) * 100)}%` }} />
                <span className="pointer-events-none absolute -top-9 right-1/2 hidden translate-x-1/2 whitespace-nowrap rounded-lg bg-ink px-2 py-1 text-[10px] text-white group-hover:block">
                  {formatJalali(new Date(`${day.day}T12:00:00`), false)} · {toFa(day.bookings)} رزرو · {formatToman(day.revenue)}
                </span>
              </div>
            ))}
          </div>
          <ul className="mt-3 grid grid-cols-2 gap-2 text-[11px] text-muted sm:grid-cols-3">
            <li>تیکت باز: <b className="text-ink">{toFa(stats.counts.openTickets)}</b></li>
            <li>درخواست برداشت معلق: <b className="text-ink">{toFa(stats.counts.pendingWithdrawals)}</b></li>
            <li>استوری فعال: <b className="text-ink">{toFa(stats.counts.stories)}</b></li>
            <li>بازگشت وجه: <b className="text-ink">{formatToman(stats.money.refunded)}</b></li>
          </ul>
        </>
      )}
    </Panel>
  );
}

async function TopSalons({ promise }: { promise: Promise<Stats> }) {
  const stats = await promise;
  return (
    <Panel title="سالن‌های برتر" description="بر اساس تعداد رزرو و درآمد واقعی" icon={<Star className="size-4" aria-hidden />}>
      {stats.topSalons.length === 0 ? (
        <EmptyState icon={<Building2 className="size-5" aria-hidden />} title="سالنی ثبت نشده است" />
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full text-right text-[12px]">
            <thead className="text-muted">
              <tr className="border-b border-line">
                <th className="py-2 font-medium">سالن</th>
                <th className="py-2 font-medium">شهر</th>
                <th className="py-2 font-medium">رزرو</th>
                <th className="py-2 font-medium">درآمد</th>
                <th className="py-2 font-medium">امتیاز</th>
              </tr>
            </thead>
            <tbody>
              {stats.topSalons.map((salon) => (
                <tr key={salon.id} className="border-b border-line/60">
                  <td className="py-2.5 font-medium text-ink">{salon.name}</td>
                  <td className="py-2.5 text-muted">{salon.city}</td>
                  <td className="py-2.5">{toFa(salon.bookings)}</td>
                  <td className="py-2.5 text-primary">{formatToman(salon.revenue)}</td>
                  <td className="py-2.5"><AdminBadge status="completed" /></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </Panel>
  );
}
