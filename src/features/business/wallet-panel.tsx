"use client";

import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { Banknote } from "lucide-react";

import { Button } from "@/components/ui/button";
import { toast } from "@/components/ui/toast";
import { formatToman } from "@/lib/utils";

export function WithdrawForm({ available }: { available: number }) {
  const router = useRouter();
  const [amount, setAmount] = useState(String(Math.min(available, Math.max(100000, available))));
  const [iban, setIban] = useState("IR");
  const [holder, setHolder] = useState("");
  const [loading, setLoading] = useState(false);

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    setLoading(true);
    try {
      const response = await fetch("/api/wallet/withdraw", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ amount: Number(amount), iban: iban.replace(/\s+/g, ""), accountHolder: holder }),
      });
      const json = (await response.json()) as { ok?: boolean; error?: string };
      if (!response.ok || !json.ok) {
        toast({ tone: "error", title: json.error ?? "ثبت درخواست ناموفق بود" });
        return;
      }
      toast({ tone: "success", title: "درخواست برداشت ثبت شد", description: "پس از تأیید مالی، مبلغ واریز می‌شود." });
      router.refresh();
    } finally {
      setLoading(false);
    }
  };

  return (
    <form onSubmit={submit} className="grid gap-3 rounded-2xl border border-secondary bg-cream p-4 text-[12px] sm:grid-cols-3">
      <label>
        <span className="mb-1 block text-muted">مبلغ (تومان) — موجودی {formatToman(available)}</span>
        <input required type="number" min={100000} max={available} step={10000} value={amount} onChange={(e) => setAmount(e.target.value)} dir="ltr" className="h-10 w-full rounded-xl border border-line bg-white px-3 text-left outline-none focus:border-primary" />
      </label>
      <label>
        <span className="mb-1 block text-muted">شماره شبا</span>
        <input required value={iban} onChange={(e) => setIban(e.target.value.toUpperCase())} dir="ltr" placeholder="IR000000000000000000000000" className="h-10 w-full rounded-xl border border-line bg-white px-3 text-left outline-none focus:border-primary" />
      </label>
      <label>
        <span className="mb-1 block text-muted">نام صاحب حساب</span>
        <input required minLength={3} value={holder} onChange={(e) => setHolder(e.target.value)} className="h-10 w-full rounded-xl border border-line bg-white px-3 outline-none focus:border-primary" />
      </label>
      <div className="sm:col-span-3">
        <Button type="submit" loading={loading} disabled={available < 100000} icon={<Banknote className="size-4" aria-hidden />}>
          ثبت درخواست برداشت
        </Button>
        {available < 100000 ? <span className="mr-3 text-muted">حداقل مبلغ برداشت ۱۰۰,۰۰۰ تومان است.</span> : null}
      </div>
    </form>
  );
}
