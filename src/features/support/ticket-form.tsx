"use client";

import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { LifeBuoy, Plus } from "lucide-react";

import { Button } from "@/components/ui/button";
import { toast } from "@/components/ui/toast";

const SUBJECTS = [
  { value: "booking", label: "مشکل در رزرو" },
  { value: "payment", label: "پرداخت و بیعانه" },
  { value: "cancel", label: "لغو و بازگشت وجه" },
  { value: "business", label: "امور کسب‌وکار" },
  { value: "report", label: "گزارش تخلف" },
  { value: "other", label: "سایر" },
];

/** Support ticket form used by customers (/account) and businesses (/business). */
export function SupportTicketForm({ compact = false }: { compact?: boolean }) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [title, setTitle] = useState("");
  const [subject, setSubject] = useState("booking");
  const [body, setBody] = useState("");
  const [loading, setLoading] = useState(false);

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    setLoading(true);
    try {
      const response = await fetch("/api/support", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ title, subject, body }),
      });
      const json = (await response.json()) as { ok?: boolean; error?: string };
      if (!response.ok || !json.ok) {
        toast({ tone: "error", title: json.error ?? "ثبت تیکت ناموفق بود" });
        return;
      }
      toast({ tone: "success", title: "تیکت شما ثبت شد", description: "کارشناسان زیبا تایم پاسخ می‌دهند." });
      setTitle("");
      setBody("");
      setOpen(false);
      router.refresh();
    } finally {
      setLoading(false);
    }
  };

  if (!open) {
    return (
      <Button size={compact ? "sm" : "md"} variant="secondary" onClick={() => setOpen(true)} icon={<Plus className="size-4" aria-hidden />}>
        ثبت تیکت جدید
      </Button>
    );
  }

  return (
    <form onSubmit={submit} className="grid gap-3 rounded-2xl border border-secondary bg-cream p-4 text-[12px] sm:grid-cols-2">
      <div className="sm:col-span-2 flex items-center gap-2 text-[13px] font-medium text-ink">
        <LifeBuoy className="size-4 text-primary" aria-hidden />
        تیکت پشتیبانی جدید
      </div>
      <label>
        <span className="mb-1 block text-muted">موضوع</span>
        <input required minLength={5} maxLength={160} value={title} onChange={(e) => setTitle(e.target.value)} placeholder="خلاصه مشکل" className="h-10 w-full rounded-xl border border-line bg-white px-3 outline-none focus:border-primary" />
      </label>
      <label>
        <span className="mb-1 block text-muted">دسته</span>
        <select value={subject} onChange={(e) => setSubject(e.target.value)} aria-label="دسته‌بندی تیکت" className="h-10 w-full rounded-xl border border-line bg-white px-3 outline-none focus:border-primary">
          {SUBJECTS.map((item) => (
            <option key={item.value} value={item.value}>{item.label}</option>
          ))}
        </select>
      </label>
      <label className="sm:col-span-2">
        <span className="mb-1 block text-muted">توضیحات</span>
        <textarea required minLength={5} maxLength={2000} rows={4} value={body} onChange={(e) => setBody(e.target.value)} placeholder="شرح کامل مشکل، شماره رزرو یا کد پیگیری را هم بنویسید." className="w-full rounded-xl border border-line bg-white p-3 outline-none focus:border-primary" />
      </label>
      <div className="flex items-center gap-2 sm:col-span-2">
        <Button type="submit" size="sm" loading={loading}>ارسال تیکت</Button>
        <Button type="button" size="sm" variant="soft" onClick={() => setOpen(false)}>انصراف</Button>
      </div>
    </form>
  );
}
