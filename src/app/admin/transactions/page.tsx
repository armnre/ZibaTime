import type { Metadata } from "next";
import Link from "next/link";
import { CreditCard, Wallet } from "lucide-react";

import { EmptyState, Panel } from "@/components/ui/panel";
import { AdminActionButton, AdminBadge } from "@/features/admin/admin-actions";
import { requireAdmin } from "@/server/admin";
import { adminListPayments, adminListWithdrawals } from "@/server/admin-service";
import { formatJalali, formatToman, toFa } from "@/lib/utils";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "تراکنش و تسویه", robots: { index: false, follow: false } };

const FILTERS = ["all", "pending", "paid", "rejected"] as const;

export default async function AdminTransactionsPage({
  searchParams,
}: {
  searchParams: Promise<{ status?: string }>;
}) {
  await requireAdmin();
  const status = (await searchParams).status ?? "pending";
  const [withdrawals, payments] = await Promise.all([
    adminListWithdrawals(status),
    adminListPayments(60),
  ]);

  return (
    <>
      <Panel
        title="درخواست‌های برداشت (Settlement)"
        description="تأیید، مبلغ از کیف پول سالن کسر و واریز ثبت می‌شود؛ رد درخواست، مبلغ را به سالن برمی‌گرداند."
        icon={<Wallet className="size-4" aria-hidden />}
      >
        <div className="mb-4 flex flex-wrap gap-1.5">
          {FILTERS.map((filter) => (
            <Link
              key={filter}
              href={`/admin/transactions?status=${filter}`}
              className={status === filter ? "rounded-full bg-secondary-soft px-3 py-1 text-[11px] text-primary" : "rounded-full border border-line px-3 py-1 text-[11px] text-muted hover:border-primary"}
            >
              {filter === "all" ? "همه" : filter === "pending" ? "در انتظار" : filter === "paid" ? "واریز شده" : "رد شده"}
            </Link>
          ))}
        </div>

        {withdrawals.length === 0 ? (
          <EmptyState icon={<Wallet className="size-5" aria-hidden />} title="درخواستی با این فیلتر وجود ندارد" description="درخواست‌های برداشت از پنل کسب‌وکار به اینجا می‌آیند." />
        ) : (
          <ul className="divide-y divide-line/70 overflow-hidden rounded-2xl border border-line text-[12px]">
            {withdrawals.map(({ request, salonName, requesterName }) => (
              <li key={request.id} className="flex flex-wrap items-center justify-between gap-3 p-4">
                <div>
                  <p className="font-medium text-ink">{salonName}</p>
                  <p className="text-[11px] text-muted" dir="ltr">{request.iban}</p>
                  <p className="text-[11px] text-muted">{requesterName} · {formatJalali(request.createdAt)}{request.adminNote ? ` · ${request.adminNote}` : ""}</p>
                </div>
                <div className="flex items-center gap-2">
                  <span className="font-bold text-primary">{formatToman(request.amount)}</span>
                  <AdminBadge status={request.status} />
                  {request.status === "pending" ? (
                    <>
                      <AdminActionButton endpoint="/api/admin/withdrawals" body={{ requestId: request.id, decision: "approve" }} label="تأیید واریز" variant="primary" confirmLabel="واریز تأیید شد" />
                      <AdminActionButton endpoint="/api/admin/withdrawals" body={{ requestId: request.id, decision: "reject", note: "رد توسط ادمین" }} label="رد" variant="danger" confirmLabel="درخواست رد شد" />
                    </>
                  ) : null}
                </div>
              </li>
            ))}
          </ul>
        )}
      </Panel>

      <Panel title="تراکنش‌های پرداخت" description="تمام بیعانه‌ها، پرداخت‌های کامل و بازگشت وجه‌ها" icon={<CreditCard className="size-4" aria-hidden />}>
        {payments.length === 0 ? (
          <EmptyState icon={<CreditCard className="size-5" aria-hidden />} title="تراکنشی ثبت نشده است" />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[680px] text-right text-[12px]">
              <thead className="text-muted">
                <tr className="border-b border-line">
                  <th className="py-2 font-medium">کاربر</th>
                  <th className="py-2 font-medium">سالن</th>
                  <th className="py-2 font-medium">مبلغ</th>
                  <th className="py-2 font-medium">درگاه / کد</th>
                  <th className="py-2 font-medium">تاریخ</th>
                  <th className="py-2 font-medium">وضعیت</th>
                </tr>
              </thead>
              <tbody>
                {payments.map(({ payment, userName, userPhone, salonName }) => (
                  <tr key={payment.id} className="border-b border-line/60">
                    <td className="py-3">
                      <p className="font-medium text-ink">{userName ?? "—"}</p>
                      <p className="text-[10px] text-muted">{userPhone ? toFa(userPhone) : ""}</p>
                    </td>
                    <td className="py-3 text-muted">{salonName ?? "—"}</td>
                    <td className={payment.amount < 0 ? "py-3 text-info" : "py-3"}>
                      {formatToman(Math.abs(payment.amount))}
                    </td>
                    <td className="py-3 text-muted" dir="ltr">{payment.gateway} · {payment.refId ? toFa(payment.refId) : "—"}</td>
                    <td className="py-3 text-muted">{formatJalali(payment.createdAt)}</td>
                    <td className="py-3"><AdminBadge status={payment.status} /></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Panel>
    </>
  );
}
