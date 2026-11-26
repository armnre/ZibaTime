"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { CalendarX2 } from "lucide-react";

import { Button } from "@/components/ui/button";
import { toast } from "@/components/ui/toast";
import { formatToman } from "@/lib/utils";

export function CancelBookingButton({
  appointmentId,
  refundable,
  refundAmount,
  compact = false,
}: {
  appointmentId: number;
  refundable: boolean;
  refundAmount: number;
  compact?: boolean;
}) {
  const router = useRouter();
  const [confirming, setConfirming] = useState(false);
  const [loading, setLoading] = useState(false);
  const [reason, setReason] = useState("");

  const cancel = async () => {
    setLoading(true);
    try {
      const response = await fetch(`/api/appointments/${appointmentId}/cancel`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ reason: reason || undefined }),
      });
      const json = (await response.json()) as {
        ok?: boolean;
        error?: string;
        refunded?: boolean;
        refundAmount?: number;
      };

      if (!response.ok || !json.ok) {
        toast({ tone: "error", title: json.error ?? "لغو رزرو ناموفق بود" });
        return;
      }

      toast({
        tone: "success",
        title: "رزرو شما لغو شد",
        description: json.refunded
          ? `بیعانه ${formatToman(json.refundAmount ?? 0)} بازگردانده می‌شود.`
          : "طبق قوانین کنسلی، بیعانه بازگردانده نمی‌شود.",
      });
      setConfirming(false);
      router.refresh();
    } catch {
      toast({ tone: "error", title: "ارتباط با سرور برقرار نشد" });
    } finally {
      setLoading(false);
    }
  };

  if (!confirming) {
    return (
      <button
        type="button"
        onClick={() => setConfirming(true)}
        className={
          compact
            ? "text-[12px] text-danger transition-colors hover:underline"
            : "inline-flex h-11 items-center gap-2 rounded-full border border-danger/40 px-5 text-[13px] text-danger transition-colors hover:bg-danger-soft"
        }
      >
        <CalendarX2 className="size-4" aria-hidden />
        لغو رزرو
      </button>
    );
  }

  return (
    <div className="w-full rounded-2xl border border-danger/30 bg-danger-soft p-4">
      <p className="text-[12px] font-medium text-danger">از لغو این رزرو مطمئن هستید؟</p>
      <p className="mt-1 text-[11px] leading-6 text-danger/90">
        {refundable
          ? `بیعانه ${formatToman(refundAmount)} به شما بازگردانده می‌شود.`
          : "کمتر از ۲۴ ساعت تا نوبت باقی مانده؛ بیعانه بازگردانده نمی‌شود."}
      </p>
      <input
        value={reason}
        onChange={(event) => setReason(event.target.value.slice(0, 300))}
        placeholder="دلیل لغو (اختیاری)"
        className="mt-3 h-10 w-full rounded-xl border border-line bg-white px-3 text-[12px] outline-none focus:border-primary"
      />
      <div className="mt-3 flex items-center gap-2">
        <Button size="sm" variant="primary" loading={loading} onClick={() => void cancel()}>
          بله، لغو کن
        </Button>
        <Button size="sm" variant="soft" onClick={() => setConfirming(false)}>
          انصراف
        </Button>
      </div>
    </div>
  );
}
