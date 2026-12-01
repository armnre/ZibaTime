import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { redirect } from "next/navigation";
import { and, desc, eq, inArray } from "drizzle-orm";
import {
  Bell,
  BellRing,
  CalendarClock,
  LifeBuoy,
  CreditCard,
  Heart,
  Phone,
  Store,
  UserRound,
  Wallet,
} from "lucide-react";

import { db } from "@/db";
import { appointments, favorites, follows, payments, reviews, salons, supportTickets } from "@/db/schema";
import { Badge } from "@/components/ui/badge";
import { RatingStars } from "@/components/ui/rating";
import { NotificationsList } from "@/features/account/notifications-list";
import { ReviewForm } from "@/features/account/review-form";
import { ProfileForm } from "@/features/auth/profile-form";
import { CancelBookingButton } from "@/features/booking/cancel-button";
import { TicketMessages } from "@/features/admin/ticket-thread";
import { SupportTicketForm } from "@/features/support/ticket-form";
import { getTicketThread } from "@/server/admin-service";
import { getCurrentUser } from "@/server/auth/session";
import { listCustomerAppointments, refundEligibility } from "@/server/booking";
import { listNotifications } from "@/server/notifications";
import { cn, formatJalali, formatToman, toFa } from "@/lib/utils";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "حساب کاربری",
  robots: { index: false, follow: false },
};

const TABS = [
  { key: "appointments", label: "نوبت‌های من", icon: CalendarClock },
  { key: "favorites", label: "علاقه‌مندی‌ها", icon: Heart },
  { key: "payments", label: "پرداخت‌ها", icon: CreditCard },
  { key: "notifications", label: "اعلان‌ها", icon: Bell },
  { key: "profile", label: "پروفایل", icon: UserRound },
  { key: "support", label: "پشتیبانی", icon: LifeBuoy },
] as const;

type TabKey = (typeof TABS)[number]["key"];

const STATUS: Record<string, { label: string; tone: "success" | "warning" | "danger" | "info" | "primary" }> = {
  pending: { label: "در انتظار پرداخت", tone: "warning" },
  confirmed: { label: "تأیید شده", tone: "success" },
  checked_in: { label: "حاضر در سالن", tone: "info" },
  completed: { label: "انجام شده", tone: "primary" },
  cancelled: { label: "لغو شده", tone: "danger" },
  no_show: { label: "عدم مراجعه", tone: "danger" },
};

const PAYMENT_STATUS: Record<string, { label: string; tone: "success" | "warning" | "danger" | "info" }> = {
  unpaid: { label: "پرداخت نشده", tone: "warning" },
  deposit_paid: { label: "بیعانه پرداخت شد", tone: "success" },
  paid: { label: "پرداخت کامل", tone: "success" },
  refunded: { label: "بازگشت وجه", tone: "info" },
  failed: { label: "ناموفق", tone: "danger" },
};

const timeOf = (date: Date) =>
  toFa(`${String(date.getHours()).padStart(2, "0")}:${String(date.getMinutes()).padStart(2, "0")}`);

export default async function AccountPage({
  searchParams,
}: {
  searchParams: Promise<{ tab?: string }>;
}) {
  const user = await getCurrentUser();
  if (!user) redirect("/auth/login?next=%2Faccount");
  const params = await searchParams;
  const tab: TabKey = (TABS.find((item) => item.key === params.tab)?.key ?? "appointments") as TabKey;

  const [rows, favoriteRows, followRows, paymentRows, notificationRows, ticketRows] = await Promise.all([
    listCustomerAppointments(user.id),
    db.select({ salon: salons }).from(favorites).innerJoin(salons, eq(favorites.salonId, salons.id)).where(eq(favorites.userId, user.id)).orderBy(desc(favorites.createdAt)),
    db.select({ salon: salons }).from(follows).innerJoin(salons, eq(follows.salonId, salons.id)).where(eq(follows.userId, user.id)).orderBy(desc(follows.createdAt)),
    db
      .select({ payment: payments, appointmentId: appointments.id, salonName: salons.name })
      .from(payments)
      .leftJoin(appointments, eq(payments.appointmentId, appointments.id))
      .leftJoin(salons, eq(appointments.salonId, salons.id))
      .where(eq(payments.userId, user.id))
      .orderBy(desc(payments.createdAt))
      .limit(100),
    listNotifications(user.id, 60),
    db.select().from(supportTickets).where(eq(supportTickets.userId, user.id)).orderBy(desc(supportTickets.lastMessageAt)).limit(30),
  ]);

  const ticketThreads = await Promise.all(ticketRows.map((ticket) => getTicketThread(ticket.id)));

  const completedIds = rows.filter((row) => row.appointment.status === "completed").map((row) => row.appointment.id);
  const reviewedIds = new Set(
    completedIds.length
      ? (
          await db
            .select({ appointmentId: reviews.appointmentId })
            .from(reviews)
            .where(and(eq(reviews.userId, user.id), inArray(reviews.appointmentId, completedIds)))
        ).map((row) => row.appointmentId)
      : [],
  );

  const now = new Date();
  const upcoming = rows.filter((row) => row.appointment.startsAt > now && !["cancelled", "completed"].includes(row.appointment.status));
  const history = rows.filter((row) => !upcoming.includes(row));
  const unread = notificationRows.filter((item) => !item.isRead).length;

  return (
    <div className="bg-cream pb-6 lg:py-8">
      <div className="container-bt grid gap-4 lg:grid-cols-12 lg:gap-5">
        <aside className="-mx-4 sm:-mx-6 lg:col-span-3 lg:mx-0">
          <div className="lg:sticky lg:top-20 lg:rounded-3xl lg:border lg:border-line lg:bg-white lg:p-5">
            <div className="bg-gradient-to-b from-secondary-soft to-cream px-4 pb-4 pt-5 sm:px-6 lg:bg-none lg:p-0">
              <div className="flex items-center gap-3">
                <span className="relative flex size-14 shrink-0 items-center justify-center overflow-hidden rounded-full bg-white text-lg font-bold text-primary ring-4 ring-white/70 lg:bg-secondary-soft lg:ring-0">
                  {user.avatarUrl ? <Image src={user.avatarUrl} alt={user.fullName} fill sizes="56px" className="object-cover" /> : user.fullName.slice(0, 1)}
                </span>
                <div className="min-w-0 flex-1">
                  <p className="truncate text-[15px] font-bold text-ink">{user.fullName}</p>
                  <p className="mt-0.5 flex items-center gap-1 text-[12px] text-muted" dir="ltr">
                    <Phone className="size-3 text-primary" aria-hidden />
                    {toFa(user.phone)}
                  </p>
                </div>
                <Link
                  href="/account?tab=profile"
                  className="rounded-full bg-white px-3 py-1.5 text-[11.5px] font-medium text-primary shadow-sm lg:hidden"
                >
                  ویرایش
                </Link>
              </div>

              <div className="mt-4 grid grid-cols-3 gap-2 text-center">
                {[
                  { value: rows.length, label: "کل نوبت‌ها" },
                  { value: upcoming.length, label: "پیش‌رو" },
                  { value: favoriteRows.length, label: "ذخیره‌شده" },
                ].map((item) => (
                  <div key={item.label} className="rounded-2xl bg-white/80 px-2 py-2.5 shadow-[0_6px_18px_-14px_rgba(152,77,110,0.6)] lg:bg-cream lg:shadow-none">
                    <p className="text-lg font-extrabold leading-none text-primary">{toFa(item.value)}</p>
                    <p className="mt-1 text-[10.5px] text-muted">{item.label}</p>
                  </div>
                ))}
              </div>
            </div>

            <nav
              className="sticky top-[calc(4rem+env(safe-area-inset-top))] z-30 flex gap-1.5 overflow-x-auto border-b border-line/70 bg-cream/95 px-4 py-2.5 backdrop-blur-xl no-scrollbar sm:px-6 lg:static lg:mt-4 lg:flex-col lg:gap-1 lg:border-0 lg:bg-transparent lg:p-0"
              aria-label="بخش‌های حساب"
            >
              {TABS.map((item) => (
                <Link
                  key={item.key}
                  href={`/account?tab=${item.key}`}
                  scroll={false}
                  aria-current={tab === item.key ? "page" : undefined}
                  className={cn(
                    "flex shrink-0 items-center gap-1.5 rounded-full px-3.5 py-2 text-[12.5px] transition-colors lg:gap-2 lg:rounded-xl lg:px-3 lg:py-2.5 lg:text-[13px]",
                    tab === item.key
                      ? "bg-primary text-white shadow-[0_8px_20px_-12px_rgba(214,51,132,0.9)]"
                      : "bg-white text-ink hover:bg-secondary-soft hover:text-primary lg:bg-transparent",
                  )}
                >
                  <item.icon className="size-4" aria-hidden />
                  {item.label}
                  {item.key === "notifications" && unread > 0 ? (
                    <span className={cn("rounded-full px-1.5 text-[10px] lg:mr-auto", tab === item.key ? "bg-white text-primary" : "bg-primary text-white")}>{toFa(unread)}</span>
                  ) : null}
                </Link>
              ))}
              {user.role === "business" || user.role === "admin" ? (
                <Link href={user.role === "admin" ? "/admin" : "/business/dashboard"} className="flex shrink-0 items-center gap-1.5 rounded-full border border-secondary bg-white px-3.5 py-2 text-[12.5px] text-primary hover:bg-secondary-soft lg:rounded-xl lg:px-3 lg:py-2.5 lg:text-[13px]">
                  <Store className="size-4" aria-hidden />
                  {user.role === "admin" ? "پنل مدیریت" : "پنل کسب‌وکار"}
                </Link>
              ) : null}
            </nav>
          </div>
        </aside>

        <section className="space-y-4 lg:col-span-9 lg:space-y-5">
          {tab === "appointments" ? (
            <>
              <Panel title="نوبت‌های پیش‌رو" icon={<CalendarClock className="size-4" aria-hidden />}>
                {upcoming.length === 0 ? (
                  <Empty text="نوبت پیش‌رویی ندارید." action={{ href: "/search", label: "رزرو نوبت جدید" }} />
                ) : (
                  <ul className="space-y-3">
                    {upcoming.map((row) => (
                      <AppointmentRow key={row.appointment.id} row={row} canCancel />
                    ))}
                  </ul>
                )}
              </Panel>
              <Panel title="تاریخچه نوبت‌ها" icon={<CalendarClock className="size-4" aria-hidden />}>
                {history.length === 0 ? (
                  <Empty text="هنوز نوبتی انجام نشده است." />
                ) : (
                  <ul className="space-y-3">
                    {history.map((row) => (
                      <AppointmentRow
                        key={row.appointment.id}
                        row={row}
                        reviewable={row.appointment.status === "completed" && !reviewedIds.has(row.appointment.id)}
                        reviewed={reviewedIds.has(row.appointment.id)}
                      />
                    ))}
                  </ul>
                )}
              </Panel>
            </>
          ) : null}

          {tab === "favorites" ? (
            <>
              <Panel title="سالن‌های ذخیره‌شده" icon={<Heart className="size-4" aria-hidden />}>
                <SalonGrid items={favoriteRows.map((row) => row.salon)} emptyText="هنوز سالنی را ذخیره نکرده‌اید." />
              </Panel>
              <Panel title="سالن‌هایی که دنبال می‌کنید" icon={<BellRing className="size-4" aria-hidden />}>
                <SalonGrid items={followRows.map((row) => row.salon)} emptyText="با دنبال‌کردن سالن، استوری‌ها و تخفیف‌های جدید آن را زودتر می‌بینید." />
              </Panel>
            </>
          ) : null}

          {tab === "payments" ? (
            <Panel title="تاریخچه پرداخت‌ها" icon={<Wallet className="size-4" aria-hidden />}>
              {paymentRows.length === 0 ? (
                <Empty text="هنوز پرداختی ثبت نشده است." />
              ) : (
                <ul className="divide-y divide-line/70 overflow-hidden rounded-2xl border border-line text-[12px]">
                  {paymentRows.map(({ payment, appointmentId, salonName }) => {
                    const status = PAYMENT_STATUS[payment.status] ?? PAYMENT_STATUS.unpaid;
                    return (
                      <li key={payment.id} className="flex flex-wrap items-center justify-between gap-2 px-4 py-3">
                        <div>
                          <p className="font-medium text-ink">{salonName ?? "زیبا تایم"}</p>
                          <p className="text-[11px] text-muted">
                            {formatJalali(payment.createdAt)} · {payment.gateway} {payment.refId ? `· ${toFa(payment.refId)}` : ""}
                          </p>
                        </div>
                        <div className="flex items-center gap-3">
                          <span className={cn("font-medium", payment.amount < 0 ? "text-info" : "text-ink")}>
                            {payment.amount < 0 ? "+" : ""}
                            {formatToman(Math.abs(payment.amount))}
                          </span>
                          <Badge tone={status.tone}>{status.label}</Badge>
                          {appointmentId ? (
                            <Link href={`/booking/${appointmentId}/confirmation`} className="text-primary hover:underline">
                              رسید
                            </Link>
                          ) : null}
                        </div>
                      </li>
                    );
                  })}
                </ul>
              )}
            </Panel>
          ) : null}

          {tab === "notifications" ? (
            <Panel title="اعلان‌ها" icon={<Bell className="size-4" aria-hidden />}>
              <NotificationsList
                initial={notificationRows.map((item) => ({
                  id: item.id,
                  title: item.title,
                  body: item.body,
                  href: item.href,
                  isRead: item.isRead,
                  type: item.type,
                  createdAt: item.createdAt.toISOString(),
                }))}
              />
            </Panel>
          ) : null}

          {tab === "support" ? (
            <Panel title="پشتیبانی و شکایات" icon={<LifeBuoy className="size-4" aria-hidden />}>
              <p className="mb-4 text-[12px] text-muted">مشکل خود را مطرح کنید؛ پاسخ کارشناسان زیبا تایم همین‌جا نمایش داده می‌شود.</p>
              <div className="mb-4">
                <SupportTicketForm compact />
              </div>
              {ticketThreads.filter(Boolean).length === 0 ? (
                <p className="rounded-2xl border border-dashed border-secondary bg-cream p-6 text-center text-[12px] text-muted">
                  هنوز تیکتی ثبت نکرده‌اید.
                </p>
              ) : (
                <ul className="space-y-3">
                  {ticketThreads.filter(Boolean).map((thread) => (
                    <li key={thread!.ticket.id} className="rounded-2xl border border-line p-4">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <p className="text-[13px] font-medium text-ink">{thread!.ticket.title}</p>
                        <Badge tone={thread!.ticket.status === "resolved" ? "success" : thread!.ticket.status === "in_progress" ? "info" : "warning"}>
                          {thread!.ticket.status === "resolved" ? "حل شد" : thread!.ticket.status === "in_progress" ? "در حال بررسی" : "باز"}
                        </Badge>
                      </div>
                      <p className="mt-0.5 text-[11px] text-muted">{formatJalali(thread!.ticket.createdAt)}</p>
                      <div className="mt-3">
                        <TicketMessages
                          messages={thread!.messages.map((message) => ({
                            id: message.message.id,
                            body: message.message.body,
                            isAdmin: message.message.isAdmin,
                            createdAt: message.message.createdAt.toISOString(),
                            senderName: message.senderName,
                          }))}
                        />
                      </div>
                    </li>
                  ))}
                </ul>
              )}
            </Panel>
          ) : null}

          {tab === "profile" ? (
            <Panel title="ویرایش پروفایل" icon={<UserRound className="size-4" aria-hidden />}>
              <div className="max-w-md">
                <ProfileForm initial={{ fullName: user.fullName, email: user.email, avatarUrl: user.avatarUrl }} compact submitLabel="ذخیره تغییرات" />
                <p className="mt-4 text-[11px] leading-6 text-muted">
                  شماره موبایل {toFa(user.phone)} شناسه ورود شماست و قابل تغییر نیست.
                </p>
              </div>
            </Panel>
          ) : null}
        </section>
      </div>
    </div>
  );
}

function Panel({ title, icon, children }: { title: string; icon: React.ReactNode; children: React.ReactNode }) {
  return (
    <section className="rounded-3xl border border-line bg-white p-4 shadow-[0_12px_30px_-26px_rgba(152,77,110,0.7)] sm:p-6">
      <h2 className="mb-4 flex items-center gap-2 text-[15px] font-bold text-ink sm:text-base">
        <span className="flex size-8 items-center justify-center rounded-full bg-secondary-soft text-primary">{icon}</span>
        {title}
      </h2>
      {children}
    </section>
  );
}

function Empty({ text, action }: { text: string; action?: { href: string; label: string } }) {
  return (
    <div className="flex flex-col items-center gap-3 rounded-2xl border border-dashed border-secondary bg-cream px-4 py-8 text-center">
      <p className="text-[12.5px] leading-6 text-muted">{text}</p>
      {action ? (
        <Link href={action.href} className="inline-flex h-10 items-center rounded-full bg-primary px-5 text-[12.5px] font-medium text-white">
          {action.label}
        </Link>
      ) : null}
    </div>
  );
}

function SalonGrid({ items, emptyText }: { items: (typeof salons.$inferSelect)[]; emptyText: string }) {
  if (items.length === 0) return <Empty text={emptyText} action={{ href: "/search", label: "جست‌وجوی سالن‌ها" }} />;
  return (
    <ul className="grid gap-3 sm:grid-cols-2">
      {items.map((salon) => (
        <li key={salon.id}>
          <Link href={`/${salon.slug}`} className="flex items-center gap-3 rounded-2xl border border-line p-3 transition-colors hover:border-primary">
            <span className="relative size-14 shrink-0 overflow-hidden rounded-xl">
              <Image src={salon.coverImage} alt={salon.name} fill sizes="56px" className="object-cover" />
            </span>
            <span className="flex-1">
              <span className="block text-[13px] font-medium text-ink">{salon.name}</span>
              <span className="text-[11px] text-muted">{salon.city}، {salon.district}</span>
              <RatingStars value={salon.rating} count={salon.reviewCount} />
            </span>
          </Link>
        </li>
      ))}
    </ul>
  );
}

function AppointmentRow({
  row,
  canCancel = false,
  reviewable = false,
  reviewed = false,
}: {
  row: Awaited<ReturnType<typeof listCustomerAppointments>>[number];
  canCancel?: boolean;
  reviewable?: boolean;
  reviewed?: boolean;
}) {
  const status = STATUS[row.appointment.status] ?? STATUS.pending;
  const refund = refundEligibility(row.appointment);
  return (
    <li className="rounded-2xl border border-line p-3.5 sm:p-4">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <Link href={`/${row.salonSlug}`} className="block truncate text-[14px] font-bold text-ink hover:text-primary">
            {row.salonName}
          </Link>
          <p className="mt-1 text-[12px] text-ink/80">
            {row.serviceName} · {row.staffName ?? "متخصص"}
          </p>
          <p className="mt-1 flex items-center gap-1 text-[11.5px] text-muted">
            <CalendarClock className="size-3.5 text-primary" aria-hidden />
            {formatJalali(row.appointment.startsAt)} · ساعت {timeOf(row.appointment.startsAt)}
          </p>
        </div>
        <span className="shrink-0"><Badge tone={status.tone}>{status.label}</Badge></span>
      </div>
      <div className="mt-3 flex flex-wrap items-center gap-x-3 gap-y-2 border-t border-line/70 pt-3 text-[11.5px] text-muted">
        <span className="flex items-center gap-1 font-medium text-ink">
          <Wallet className="size-3.5 text-primary" aria-hidden />
          {formatToman(row.appointment.totalPrice - row.appointment.discountAmount)}
          {row.appointment.discountAmount > 0 ? ` (با ${formatToman(row.appointment.discountAmount)} تخفیف)` : ""}
        </span>
        <Link href={`/booking/${row.appointment.id}/confirmation`} className="ms-auto inline-flex h-8 items-center rounded-full bg-secondary-soft px-3 font-medium text-primary">
          جزئیات و QR
        </Link>
        {canCancel ? <CancelBookingButton appointmentId={row.appointment.id} refundable={refund.refundable} refundAmount={refund.refundAmount} compact /> : null}
        {reviewable ? <ReviewForm appointmentId={row.appointment.id} salonName={row.salonName} /> : null}
        {reviewed ? <span className="text-success">نظر شما ثبت شده ✓</span> : null}
      </div>
    </li>
  );
}
