import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { asc, eq } from "drizzle-orm";
import { CalendarDays, ChevronLeft, ChevronRight, TrendingUp, Users, Wallet } from "lucide-react";

import { db } from "@/db";
import { staff } from "@/db/schema";
import { Badge } from "@/components/ui/badge";
import { AppointmentActions } from "@/features/business/appointment-actions";
import { getBusinessContext, getSalonAppointments, getSalonStats } from "@/server/business";
import { getWalletSummary } from "@/server/wallet";
import { cn, formatJalali, formatToman, toFa, WEEK_DAYS_FA } from "@/lib/utils";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "داشبورد کسب‌وکار", robots: { index: false, follow: false } };

const STATUS: Record<string, { label: string; tone: "success" | "warning" | "danger" | "info" | "primary" }> = {
  pending: { label: "در انتظار پرداخت", tone: "warning" },
  confirmed: { label: "تأیید شده", tone: "success" },
  checked_in: { label: "حاضر در سالن", tone: "info" },
  completed: { label: "انجام شده", tone: "primary" },
  cancelled: { label: "لغو شده", tone: "danger" },
  no_show: { label: "عدم مراجعه", tone: "danger" },
};

const dayKey = (date: Date) =>
  `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;
const timeOf = (date: Date) =>
  toFa(`${String(date.getHours()).padStart(2, "0")}:${String(date.getMinutes()).padStart(2, "0")}`);

export default async function BusinessDashboardPage({
  searchParams,
}: {
  searchParams: Promise<{ date?: string; view?: string; staff?: string }>;
}) {
  const context = await getBusinessContext();
  if (!context?.salon) redirect("/business");
  const salon = context.salon;
  const params = await searchParams;

  const view = params.view === "week" ? "week" : "day";
  const parsed = params.date ? new Date(`${params.date}T00:00:00`) : new Date();
  const anchor = Number.isNaN(parsed.getTime()) ? new Date() : parsed;
  anchor.setHours(0, 0, 0, 0);
  const staffFilter = params.staff ? Number(params.staff) : null;

  // Persian week starts on Saturday
  const weekStart = new Date(anchor);
  weekStart.setDate(anchor.getDate() - ((anchor.getDay() + 1) % 7));
  const from = view === "week" ? weekStart : anchor;
  const to = new Date(from.getTime() + (view === "week" ? 7 : 1) * 86_400_000);

  const [items, stats, wallet, staffRows] = await Promise.all([
    getSalonAppointments({ salonId: salon.id, from, to, staffId: staffFilter }),
    getSalonStats(salon.id),
    getWalletSummary(salon.id),
    db.select().from(staff).where(eq(staff.salonId, salon.id)).orderBy(asc(staff.id)),
  ]);

  const shift = (days: number) => {
    const next = new Date(from);
    next.setDate(from.getDate() + days);
    const query = new URLSearchParams({ view, date: dayKey(next) });
    if (staffFilter) query.set("staff", String(staffFilter));
    return `/business/dashboard?${query.toString()}`;
  };
  const withParams = (updates: Record<string, string | null>) => {
    const query = new URLSearchParams({ view, date: dayKey(from) });
    if (staffFilter) query.set("staff", String(staffFilter));
    for (const [key, value] of Object.entries(updates)) {
      if (value === null) query.delete(key);
      else query.set(key, value);
    }
    return `/business/dashboard?${query.toString()}`;
  };

  const days = Array.from({ length: view === "week" ? 7 : 1 }).map((_, index) => new Date(from.getTime() + index * 86_400_000));
  const maxDaily = Math.max(1, ...stats.daily.map((day) => day.count));

  return (
    <>
      <section className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {[
          { label: "نوبت امروز", value: toFa(stats.todayCount), icon: CalendarDays, hint: `${formatToman(stats.todayRevenue)} فروش` },
          { label: "موجودی قابل برداشت", value: formatToman(wallet.available), icon: Wallet, hint: `کارمزد پلتفرم ${toFa(wallet.feePercent)}٪` },
          { label: "مشتری‌ها", value: toFa(stats.totals.customers), icon: Users, hint: `${toFa(stats.totals.completed)} خدمت انجام‌شده` },
          { label: "کل نوبت‌ها", value: toFa(stats.totals.total), icon: TrendingUp, hint: `${toFa(stats.totals.cancelled)} لغو` },
        ].map((card) => (
          <div key={card.label} className="rounded-3xl border border-line bg-white p-4">
            <div className="flex items-center justify-between">
              <p className="text-[11px] text-muted">{card.label}</p>
              <card.icon className="size-4 text-primary" aria-hidden />
            </div>
            <p className="mt-2 text-lg font-bold text-ink">{card.value}</p>
            <p className="text-[10px] text-muted">{card.hint}</p>
          </div>
        ))}
      </section>

      <section className="rounded-3xl border border-line bg-white p-5">
        <h2 className="text-base font-bold text-ink">۳۰ روز اخیر</h2>
        <p className="text-[11px] text-muted">تعداد نوبت‌های تأییدشده/انجام‌شده در هر روز</p>
        {stats.daily.length === 0 ? (
          <p className="mt-4 rounded-2xl bg-cream p-5 text-center text-[12px] text-muted">هنوز داده‌ای ثبت نشده است.</p>
        ) : (
          <div className="mt-4 flex h-32 items-end gap-1" role="img" aria-label="نمودار نوبت‌های ۳۰ روز اخیر">
            {stats.daily.map((day) => (
              <div key={day.day} className="group relative flex-1">
                <div className="w-full rounded-t-md bg-gradient-to-t from-primary to-secondary transition-opacity group-hover:opacity-80" style={{ height: `${Math.max(6, (day.count / maxDaily) * 100)}%` }} />
                <span className="pointer-events-none absolute -top-8 right-1/2 hidden translate-x-1/2 whitespace-nowrap rounded-lg bg-ink px-2 py-1 text-[10px] text-white group-hover:block">
                  {formatJalali(new Date(`${day.day}T12:00:00`), false)}: {toFa(day.count)} نوبت · {formatToman(day.revenue)}
                </span>
              </div>
            ))}
          </div>
        )}
      </section>

      <section className="rounded-3xl border border-line bg-white p-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-base font-bold text-ink">تقویم نوبت‌ها</h2>
            <p className="text-[11px] text-muted">
              {view === "week" ? `هفته ${formatJalali(from, false)} تا ${formatJalali(new Date(to.getTime() - 1), false)}` : `${WEEK_DAYS_FA[(from.getDay() + 1) % 7]} ${formatJalali(from)}`}
            </p>
          </div>
          <div className="flex items-center gap-2">
            <Link href={withParams({ view: "day" })} className={cn("rounded-full px-3 py-1.5 text-[11px]", view === "day" ? "bg-primary text-white" : "border border-line text-ink")}>روزانه</Link>
            <Link href={withParams({ view: "week" })} className={cn("rounded-full px-3 py-1.5 text-[11px]", view === "week" ? "bg-primary text-white" : "border border-line text-ink")}>هفتگی</Link>
            <Link href={shift(view === "week" ? -7 : -1)} className="flex size-8 items-center justify-center rounded-full border border-line hover:border-primary" aria-label="قبلی"><ChevronRight className="size-4" /></Link>
            <Link href={withParams({ date: dayKey(new Date()) })} className="rounded-full border border-line px-3 py-1.5 text-[11px] hover:border-primary">امروز</Link>
            <Link href={shift(view === "week" ? 7 : 1)} className="flex size-8 items-center justify-center rounded-full border border-line hover:border-primary" aria-label="بعدی"><ChevronLeft className="size-4" /></Link>
          </div>
        </div>

        <div className="mt-3 flex flex-wrap gap-1.5">
          <Link href={withParams({ staff: null })} className={cn("rounded-full px-3 py-1 text-[11px]", !staffFilter ? "bg-secondary-soft text-primary" : "border border-line text-muted")}>همه متخصص‌ها</Link>
          {staffRows.map((member) => (
            <Link key={member.id} href={withParams({ staff: String(member.id) })} className={cn("rounded-full px-3 py-1 text-[11px]", staffFilter === member.id ? "bg-secondary-soft text-primary" : "border border-line text-muted")}>
              {member.name}
            </Link>
          ))}
        </div>

        <div className={cn("mt-4 grid gap-3", view === "week" && "md:grid-cols-2 xl:grid-cols-7")}>
          {days.map((day) => {
            const dayItems = items.filter((item) => dayKey(item.startsAt) === dayKey(day));
            return (
              <div key={dayKey(day)} className="rounded-2xl border border-line">
                <p className="border-b border-line bg-cream px-3 py-2 text-[11px] font-medium text-ink">
                  {WEEK_DAYS_FA[(day.getDay() + 1) % 7]} {formatJalali(day, false)} <span className="text-muted">({toFa(dayItems.length)})</span>
                </p>
                {dayItems.length === 0 ? (
                  <p className="p-3 text-center text-[11px] text-muted">نوبتی نیست</p>
                ) : (
                  <ul className="divide-y divide-line/70">
                    {dayItems.map((item) => {
                      const status = STATUS[item.status] ?? STATUS.pending;
                      return (
                        <li key={item.id} className="p-3 text-[11px]">
                          <div className="flex items-center justify-between gap-2">
                            <span className="font-bold text-primary">{timeOf(item.startsAt)}</span>
                            <Badge tone={status.tone}>{status.label}</Badge>
                          </div>
                          <p className="mt-1 font-medium text-ink">{item.serviceName ?? "خدمت"}</p>
                          <p className="text-muted">{item.customerName ?? "مشتری"} · {item.staffName ?? "-"}</p>
                          <p className="text-muted">{formatToman(item.totalPrice)} · کد {item.checkinCode}</p>
                          <AppointmentActions id={item.id} status={item.status} compact />
                        </li>
                      );
                    })}
                  </ul>
                )}
              </div>
            );
          })}
        </div>
      </section>
    </>
  );
}
