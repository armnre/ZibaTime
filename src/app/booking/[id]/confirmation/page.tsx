import type { Metadata } from "next";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import QRCode from "qrcode";
import {
  CalendarDays,
  CheckCircle2,
  Clock,
  CreditCard,
  Download,
  MapPin,
  TriangleAlert,
  UserRound,
} from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { CancelBookingButton } from "@/features/booking/cancel-button";
import { RetryPaymentButton } from "@/features/booking/retry-payment-button";
import { getCurrentUser } from "@/server/auth/session";
import { getAppointmentDetail, refundEligibility } from "@/server/booking";
import { formatDuration, formatJalali, formatToman, toFa } from "@/lib/utils";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "تأییدیه رزرو",
  robots: { index: false, follow: false },
};

const STATUS_LABEL: Record<string, { label: string; tone: "success" | "warning" | "danger" | "info" }> = {
  pending: { label: "در انتظار پرداخت", tone: "warning" },
  confirmed: { label: "تأیید شده", tone: "success" },
  checked_in: { label: "حاضر در سالن", tone: "info" },
  completed: { label: "انجام شده", tone: "success" },
  cancelled: { label: "لغو شده", tone: "danger" },
  no_show: { label: "عدم مراجعه", tone: "danger" },
};

export default async function ConfirmationPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ payment?: string; ref?: string; message?: string }>;
}) {
  const [{ id }, query] = await Promise.all([params, searchParams]);
  const user = await getCurrentUser();
  if (!user) redirect(`/auth/login?next=${encodeURIComponent(`/booking/${id}/confirmation`)}`);

  const appointmentId = Number(id);
  if (!Number.isInteger(appointmentId)) notFound();

  const detail = await getAppointmentDetail(appointmentId);
  if (!detail || detail.appointment.customerId !== user.id) notFound();

  const { appointment } = detail;
  const status = STATUS_LABEL[appointment.status] ?? STATUS_LABEL.pending;
  const paid = appointment.paymentStatus === "deposit_paid" || appointment.paymentStatus === "paid";
  const refund = refundEligibility(appointment);

  const qrSvg = await QRCode.toString(
    `ZIBATIME|${appointment.checkinCode ?? appointment.id}|${appointment.id}`,
    { type: "svg", margin: 0, color: { dark: "#1F1F1F", light: "#0000" } },
  );

  const time = `${String(appointment.startsAt.getHours()).padStart(2, "0")}:${String(
    appointment.startsAt.getMinutes(),
  ).padStart(2, "0")}`;

  return (
    <div className="bg-cream py-10">
      <div className="container-bt max-w-3xl space-y-5">
        {query.payment === "success" || (paid && !query.payment) ? (
          <div className="flex items-start gap-3 rounded-3xl border border-success/30 bg-success-soft p-5">
            <CheckCircle2 className="mt-0.5 size-6 shrink-0 text-success" aria-hidden />
            <div>
              <p className="text-sm font-bold text-success">رزرو شما با موفقیت ثبت شد!</p>
              <p className="mt-1 text-[12px] leading-6 text-success/90">
                جزئیات رزرو برای شما ذخیره شد.
                {query.ref ? ` کد پیگیری پرداخت: ${toFa(query.ref)}` : ""}
              </p>
            </div>
          </div>
        ) : null}

        {query.payment && query.payment !== "success" ? (
          <div className="flex items-start gap-3 rounded-3xl border border-warning/30 bg-warning-soft p-5">
            <TriangleAlert className="mt-0.5 size-6 shrink-0 text-warning" aria-hidden />
            <div>
              <p className="text-sm font-bold text-warning">
                {query.payment === "cancelled" ? "پرداخت توسط شما لغو شد" : "پرداخت ناموفق بود"}
              </p>
              <p className="mt-1 text-[12px] leading-6 text-warning/90">
                {query.message
                  ? decodeURIComponent(query.message)
                  : "زمان انتخابی تا چند دقیقه برای شما نگه داشته می‌شود؛ می‌توانید دوباره پرداخت کنید."}
              </p>
            </div>
          </div>
        ) : null}

        <section className="rounded-3xl border border-line bg-white p-6">
          <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
            <div>
              <h1 className="text-lg font-bold text-ink">{detail.salonName}</h1>
              <p className="mt-1 text-[12px] text-muted">{detail.serviceName}</p>
            </div>
            <Badge tone={status.tone}>{status.label}</Badge>
          </div>

          <div className="grid gap-4 sm:grid-cols-[1fr_auto]">
            <ul className="divide-y divide-line/70 overflow-hidden rounded-2xl border border-line text-[12px]">
              <li className="flex items-center justify-between px-4 py-3">
                <span className="flex items-center gap-2 text-muted">
                  <CalendarDays className="size-3.5 text-primary" aria-hidden />
                  تاریخ و ساعت
                </span>
                <span className="font-medium text-ink">
                  {formatJalali(appointment.startsAt)} — {toFa(time)}
                </span>
              </li>
              <li className="flex items-center justify-between px-4 py-3">
                <span className="flex items-center gap-2 text-muted">
                  <Clock className="size-3.5 text-primary" aria-hidden />
                  مدت خدمت
                </span>
                <span className="text-ink">
                  {formatDuration(detail.serviceDuration ?? 60)}
                </span>
              </li>
              <li className="flex items-center justify-between px-4 py-3">
                <span className="flex items-center gap-2 text-muted">
                  <UserRound className="size-3.5 text-primary" aria-hidden />
                  متخصص
                </span>
                <span className="text-ink">{detail.staffName ?? "-"}</span>
              </li>
              <li className="flex items-center justify-between px-4 py-3">
                <span className="flex items-center gap-2 text-muted">
                  <CreditCard className="size-3.5 text-primary" aria-hidden />
                  مبلغ کل / بیعانه
                </span>
                <span className="text-ink">
                  {formatToman(appointment.totalPrice)} /{" "}
                  <span className={paid ? "text-success" : "text-warning"}>
                    {formatToman(appointment.depositAmount)} {paid ? "(پرداخت شد)" : "(پرداخت نشده)"}
                  </span>
                </span>
              </li>
              <li className="flex items-center justify-between px-4 py-3">
                <span className="flex items-center gap-2 text-muted">
                  <MapPin className="size-3.5 text-primary" aria-hidden />
                  آدرس
                </span>
                <span className="max-w-[60%] text-left text-ink">{detail.salonAddress}</span>
              </li>
            </ul>

            <div className="flex flex-col items-center justify-center gap-2 rounded-2xl border border-line p-4">
              <div
                className="size-28 [&>svg]:size-full"
                dangerouslySetInnerHTML={{ __html: qrSvg }}
                aria-hidden
              />
              <p className="text-[11px] text-muted">کد ورود به سالن</p>
              <p dir="ltr" className="text-[13px] font-bold text-primary">
                {appointment.checkinCode ?? `BT${appointment.id}`}
              </p>
            </div>
          </div>

          <div className="mt-5 flex flex-wrap items-center gap-3">
            {!paid && appointment.status !== "cancelled" ? (
              <RetryPaymentButton
                appointmentId={appointment.id}
                amount={appointment.depositAmount}
              />
            ) : null}

            <a
              href={`/api/appointments/${appointment.id}/ics`}
              className="inline-flex h-11 items-center gap-2 rounded-full border border-line px-5 text-[13px] text-ink transition-colors hover:border-primary hover:text-primary"
            >
              <Download className="size-4" aria-hidden />
              افزودن به تقویم
            </a>

            <Link
              href={`/${detail.salonSlug}`}
              className="inline-flex h-11 items-center rounded-full border border-line px-5 text-[13px] text-ink transition-colors hover:border-primary hover:text-primary"
            >
              صفحه سالن
            </Link>

            {appointment.status !== "cancelled" && appointment.status !== "completed" ? (
              <CancelBookingButton
                appointmentId={appointment.id}
                refundable={refund.refundable}
                refundAmount={refund.refundAmount}
              />
            ) : null}
          </div>

          <p className="mt-4 rounded-2xl bg-cream p-4 text-[11px] leading-6 text-muted">
            قوانین کنسلی: لغو تا {toFa(24)} ساعت پیش از نوبت، بازگشت کامل بیعانه دارد. پس از آن
            بیعانه بازگردانده نمی‌شود.
            {appointment.status === "pending" && !paid
              ? " رزرو پرداخت‌نشده پس از ۱۰ دقیقه به‌صورت خودکار آزاد می‌شود."
              : ""}
          </p>
        </section>

        <Link
          href="/account"
          className="block text-center text-[12px] text-primary transition-colors hover:text-primary-hover"
        >
          مشاهده همه نوبت‌های من
        </Link>
      </div>
    </div>
  );
}
