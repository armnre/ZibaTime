import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { Wallet } from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { WithdrawForm } from "@/features/business/wallet-panel";
import { getBusinessContext } from "@/server/business";
import { getWalletSummary, listWalletTransactions, listWithdrawals } from "@/server/wallet";
import { cn, formatJalali, formatToman, toFa } from "@/lib/utils";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "کیف پول و تسویه", robots: { index: false, follow: false } };

const TX_LABEL: Record<string, string> = { earning: "درآمد خدمت", withdrawal_request: "درخواست برداشت", payout: "واریز", adjustment: "اصلاحیه" };
const TX_STATUS: Record<string, { label: string; tone: "success" | "warning" | "danger" }> = { settled: { label: "تسویه‌شده", tone: "success" }, pending: { label: "در انتظار", tone: "warning" }, rejected: { label: "رد شده", tone: "danger" } };
const WD_STATUS: Record<string, { label: string; tone: "success" | "warning" | "danger" | "info" }> = { pending: { label: "در انتظار بررسی", tone: "warning" }, approved: { label: "تأیید شده", tone: "info" }, paid: { label: "واریز شد", tone: "success" }, rejected: { label: "رد شد", tone: "danger" } };

export default async function WalletPage() {
  const context = await getBusinessContext();
  if (!context?.salon) redirect("/business");
  const [summary, transactions, withdrawals] = await Promise.all([
    getWalletSummary(context.salon.id),
    listWalletTransactions(context.salon.id),
    listWithdrawals(context.salon.id),
  ]);

  return (
    <>
      <section className="rounded-3xl border border-line bg-white p-6">
        <h1 className="flex items-center gap-2 text-base font-bold text-ink">
          <span className="flex size-8 items-center justify-center rounded-full bg-secondary-soft text-primary"><Wallet className="size-4" aria-hidden /></span>
          کیف پول کسب‌وکار
        </h1>
        <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {[
            { label: "موجودی قابل برداشت", value: summary.available, highlight: true },
            { label: "در انتظار تسویه", value: summary.pendingWithdrawals },
            { label: "کل درآمد خالص", value: summary.totalEarned },
            { label: `کارمزد پلتفرم (${toFa(summary.feePercent)}٪)`, value: summary.totalFees },
          ].map((card) => (
            <div key={card.label} className={cn("rounded-2xl p-4", card.highlight ? "bg-primary text-white" : "bg-cream")}>
              <p className={cn("text-[11px]", card.highlight ? "text-white/80" : "text-muted")}>{card.label}</p>
              <p className="mt-1 text-lg font-bold">{formatToman(card.value)}</p>
            </div>
          ))}
        </div>
        <p className="mt-3 text-[11px] leading-6 text-muted">موجودی همیشه از جمع زنده تراکنش‌های دیتابیس محاسبه می‌شود؛ با «تکمیل خدمت» هر نوبت، مبلغ خالص (پس از کسر کارمزد) به کیف پول اضافه می‌شود.</p>
      </section>

      <section className="rounded-3xl border border-line bg-white p-6">
        <h2 className="mb-3 text-[14px] font-bold text-ink">درخواست برداشت (Settlement)</h2>
        <WithdrawForm available={summary.available} />
        {withdrawals.length > 0 ? (
          <ul className="mt-4 divide-y divide-line/70 overflow-hidden rounded-2xl border border-line text-[12px]">
            {withdrawals.map((item) => {
              const status = WD_STATUS[item.status] ?? WD_STATUS.pending;
              return (
                <li key={item.id} className="flex flex-wrap items-center justify-between gap-2 px-4 py-3">
                  <div>
                    <p className="font-medium text-ink">{formatToman(item.amount)}</p>
                    <p className="text-[11px] text-muted" dir="ltr">{item.iban} · {item.accountHolder}</p>
                  </div>
                  <div className="flex items-center gap-2 text-[11px] text-muted">
                    {formatJalali(item.createdAt)}
                    <Badge tone={status.tone}>{status.label}</Badge>
                  </div>
                </li>
              );
            })}
          </ul>
        ) : null}
      </section>

      <section className="rounded-3xl border border-line bg-white p-6">
        <h2 className="mb-3 text-[14px] font-bold text-ink">تاریخچه تراکنش‌ها</h2>
        {transactions.length === 0 ? <p className="rounded-2xl bg-cream p-6 text-center text-[12px] text-muted">هنوز تراکنشی ثبت نشده است.</p> : (
          <ul className="divide-y divide-line/70 overflow-hidden rounded-2xl border border-line text-[12px]">
            {transactions.map((tx) => {
              const status = TX_STATUS[tx.status] ?? TX_STATUS.settled;
              return (
                <li key={tx.id} className="flex flex-wrap items-center justify-between gap-2 px-4 py-3">
                  <div>
                    <p className="font-medium text-ink">{TX_LABEL[tx.type] ?? tx.type}</p>
                    <p className="text-[11px] text-muted">{tx.description} · {formatJalali(tx.createdAt)}{tx.grossAmount ? ` · ناخالص ${formatToman(tx.grossAmount)} − کارمزد ${formatToman(tx.platformFee)}` : ""}</p>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className={cn("font-bold", tx.amount >= 0 ? "text-success" : "text-danger")}>{tx.amount >= 0 ? "+" : "−"}{formatToman(Math.abs(tx.amount))}</span>
                    <Badge tone={status.tone}>{status.label}</Badge>
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </section>
    </>
  );
}
