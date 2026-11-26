"use client";

import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { Plus, Power } from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { toast } from "@/components/ui/toast";
import { cn, formatJalali, formatToman, toFa } from "@/lib/utils";

export type CouponRow = {
  id: number;
  code: string;
  type: "percent" | "amount";
  value: number;
  maxDiscount: number | null;
  minOrder: number;
  usageLimit: number | null;
  usedCount: number;
  perUserLimit: number;
  isActive: boolean;
  expiresAt: string | null;
};

const EMPTY = { code: "", type: "percent" as "percent" | "amount", value: "20", maxDiscount: "", minOrder: "", usageLimit: "", perUserLimit: "1", expiresAt: "" };

export function CouponManager({ initial }: { initial: CouponRow[] }) {
  const router = useRouter();
  const [form, setForm] = useState(EMPTY);
  const [open, setOpen] = useState(false);
  const [loading, setLoading] = useState(false);

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    setLoading(true);
    try {
      const response = await fetch("/api/business/coupons", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...form,
          value: Number(form.value),
          maxDiscount: form.maxDiscount ? Number(form.maxDiscount) : undefined,
          minOrder: form.minOrder ? Number(form.minOrder) : undefined,
          usageLimit: form.usageLimit ? Number(form.usageLimit) : undefined,
          perUserLimit: Number(form.perUserLimit),
        }),
      });
      const json = (await response.json()) as { ok?: boolean; error?: string };
      if (!response.ok || !json.ok) {
        toast({ tone: "error", title: json.error ?? "ساخت کوپن ناموفق بود" });
        return;
      }
      toast({ tone: "success", title: `کوپن ${form.code.toUpperCase()} ساخته شد` });
      setForm(EMPTY);
      setOpen(false);
      router.refresh();
    } finally {
      setLoading(false);
    }
  };

  const toggle = async (coupon: CouponRow) => {
    const response = await fetch("/api/business/coupons", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id: coupon.id, isActive: !coupon.isActive }),
    });
    if (response.ok) router.refresh();
  };

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <p className="text-[12px] text-muted">{toFa(initial.length)} کوپن</p>
        <Button size="sm" onClick={() => setOpen(true)} icon={<Plus className="size-4" aria-hidden />}>کوپن جدید</Button>
      </div>

      {open ? (
        <form onSubmit={submit} className="grid gap-3 rounded-2xl border border-secondary bg-cream p-4 text-[12px] sm:grid-cols-3">
          <label><span className="mb-1 block text-muted">کد</span><input required minLength={3} value={form.code} onChange={(e) => setForm({ ...form, code: e.target.value.toUpperCase() })} dir="ltr" className="h-10 w-full rounded-xl border border-line bg-white px-3 text-left uppercase outline-none focus:border-primary" placeholder="SPRING20" /></label>
          <label><span className="mb-1 block text-muted">نوع</span><select value={form.type} onChange={(e) => setForm({ ...form, type: e.target.value as "percent" | "amount" })} className="h-10 w-full rounded-xl border border-line bg-white px-3 outline-none focus:border-primary"><option value="percent">درصدی</option><option value="amount">مبلغ ثابت (تومان)</option></select></label>
          <label><span className="mb-1 block text-muted">{form.type === "percent" ? "درصد تخفیف" : "مبلغ تخفیف"}</span><input required type="number" min={1} value={form.value} onChange={(e) => setForm({ ...form, value: e.target.value })} dir="ltr" className="h-10 w-full rounded-xl border border-line bg-white px-3 text-left outline-none focus:border-primary" /></label>
          <label><span className="mb-1 block text-muted">سقف تخفیف (تومان)</span><input type="number" min={0} value={form.maxDiscount} onChange={(e) => setForm({ ...form, maxDiscount: e.target.value })} dir="ltr" className="h-10 w-full rounded-xl border border-line bg-white px-3 text-left outline-none focus:border-primary" /></label>
          <label><span className="mb-1 block text-muted">حداقل سفارش (تومان)</span><input type="number" min={0} value={form.minOrder} onChange={(e) => setForm({ ...form, minOrder: e.target.value })} dir="ltr" className="h-10 w-full rounded-xl border border-line bg-white px-3 text-left outline-none focus:border-primary" /></label>
          <label><span className="mb-1 block text-muted">سقف استفاده کل</span><input type="number" min={1} value={form.usageLimit} onChange={(e) => setForm({ ...form, usageLimit: e.target.value })} dir="ltr" className="h-10 w-full rounded-xl border border-line bg-white px-3 text-left outline-none focus:border-primary" placeholder="نامحدود" /></label>
          <label><span className="mb-1 block text-muted">سقف هر کاربر</span><input type="number" min={0} max={20} value={form.perUserLimit} onChange={(e) => setForm({ ...form, perUserLimit: e.target.value })} dir="ltr" className="h-10 w-full rounded-xl border border-line bg-white px-3 text-left outline-none focus:border-primary" /></label>
          <label><span className="mb-1 block text-muted">تاریخ انقضا</span><input type="date" value={form.expiresAt} onChange={(e) => setForm({ ...form, expiresAt: e.target.value })} dir="ltr" className="h-10 w-full rounded-xl border border-line bg-white px-3 text-left outline-none focus:border-primary" /></label>
          <div className="flex items-end gap-2">
            <Button type="submit" size="sm" loading={loading}>ساخت کوپن</Button>
            <Button type="button" size="sm" variant="soft" onClick={() => setOpen(false)}>انصراف</Button>
          </div>
        </form>
      ) : null}

      <ul className="divide-y divide-line/70 overflow-hidden rounded-2xl border border-line">
        {initial.length === 0 ? <li className="p-6 text-center text-[12px] text-muted">هنوز کوپنی نساخته‌اید.</li> : null}
        {initial.map((coupon) => (
          <li key={coupon.id} className={cn("flex flex-wrap items-center justify-between gap-3 p-4", !coupon.isActive && "opacity-60")}>
            <div>
              <p className="text-[13px] font-bold text-primary" dir="ltr">{coupon.code}</p>
              <p className="text-[11px] text-muted">
                {coupon.type === "percent" ? `${toFa(coupon.value)}٪` : formatToman(coupon.value)} تخفیف
                {coupon.maxDiscount ? ` · سقف ${formatToman(coupon.maxDiscount)}` : ""}
                {coupon.minOrder ? ` · حداقل سفارش ${formatToman(coupon.minOrder)}` : ""}
                {" · "}استفاده {toFa(coupon.usedCount)}{coupon.usageLimit ? ` از ${toFa(coupon.usageLimit)}` : ""}
                {coupon.expiresAt ? ` · تا ${formatJalali(new Date(coupon.expiresAt))}` : ""}
              </p>
            </div>
            <div className="flex items-center gap-2">
              <Badge tone={coupon.isActive ? "success" : "neutral"}>{coupon.isActive ? "فعال" : "غیرفعال"}</Badge>
              <button type="button" onClick={() => void toggle(coupon)} className="flex size-8 items-center justify-center rounded-full border border-line text-muted hover:border-primary hover:text-primary" aria-label="تغییر وضعیت"><Power className="size-3.5" /></button>
            </div>
          </li>
        ))}
      </ul>
    </div>
  );
}
