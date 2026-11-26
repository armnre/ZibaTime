"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Star } from "lucide-react";

import { Button } from "@/components/ui/button";
import { toast } from "@/components/ui/toast";
import { cn, toFa } from "@/lib/utils";

export function ReviewForm({ appointmentId, salonName }: { appointmentId: number; salonName: string }) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [rating, setRating] = useState(5);
  const [comment, setComment] = useState("");
  const [loading, setLoading] = useState(false);

  const submit = async () => {
    setLoading(true);
    try {
      const response = await fetch("/api/reviews", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ appointmentId, rating, comment: comment || undefined }),
      });
      const json = (await response.json()) as { ok?: boolean; error?: string };
      if (!response.ok || !json.ok) {
        toast({ tone: "error", title: json.error ?? "ثبت نظر ناموفق بود" });
        return;
      }
      toast({ tone: "success", title: "نظر شما ثبت شد", description: `امتیاز ${salonName} به‌روزرسانی شد.` });
      setOpen(false);
      router.refresh();
    } catch {
      toast({ tone: "error", title: "ارتباط با سرور برقرار نشد" });
    } finally {
      setLoading(false);
    }
  };

  if (!open) {
    return (
      <button type="button" onClick={() => setOpen(true)} className="inline-flex items-center gap-1 text-[12px] text-primary hover:underline">
        <Star className="size-3.5" aria-hidden />
        ثبت نظر و امتیاز
      </button>
    );
  }

  return (
    <div className="mt-3 w-full rounded-2xl border border-secondary bg-cream p-4">
      <p className="text-[12px] font-medium text-ink">تجربه شما از {salonName} چطور بود؟</p>
      <div className="mt-2 flex items-center gap-1" role="radiogroup" aria-label="امتیاز">
        {[1, 2, 3, 4, 5].map((value) => (
          <button
            key={value}
            type="button"
            role="radio"
            aria-checked={rating === value}
            aria-label={`${toFa(value)} ستاره`}
            onClick={() => setRating(value)}
            className="p-0.5"
          >
            <Star className={cn("size-6 transition-colors", value <= rating ? "fill-[#F5B301] text-[#F5B301]" : "fill-line text-line")} />
          </button>
        ))}
        <span className="mr-2 text-[12px] text-muted">{toFa(rating)} از ۵</span>
      </div>
      <textarea
        value={comment}
        onChange={(event) => setComment(event.target.value.slice(0, 600))}
        rows={3}
        placeholder="نظر خود را بنویسید (اختیاری)"
        className="mt-3 w-full rounded-xl border border-line bg-white p-3 text-[12px] outline-none focus:border-primary"
      />
      <div className="mt-3 flex items-center gap-2">
        <Button size="sm" loading={loading} onClick={() => void submit()}>
          ثبت نظر
        </Button>
        <Button size="sm" variant="soft" onClick={() => setOpen(false)}>
          انصراف
        </Button>
      </div>
    </div>
  );
}
