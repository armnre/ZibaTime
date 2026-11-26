"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { CheckCircle2, LogIn } from "lucide-react";

import { Button } from "@/components/ui/button";
import { toast } from "@/components/ui/toast";

export function AppointmentActions({
  id,
  status,
  compact = false,
  onDone,
}: {
  id: number;
  status: string;
  compact?: boolean;
  onDone?: () => void;
}) {
  const router = useRouter();
  const [loading, setLoading] = useState<"checkin" | "complete" | null>(null);

  const call = async (action: "checkin" | "complete") => {
    setLoading(action);
    try {
      const response = await fetch(`/api/appointments/${id}/${action}`, { method: "POST" });
      const json = (await response.json()) as { ok?: boolean; error?: string };
      if (!response.ok || !json.ok) {
        toast({ tone: "error", title: json.error ?? "عملیات ناموفق بود" });
        return;
      }
      toast({
        tone: "success",
        title: action === "checkin" ? "پذیرش ثبت شد" : "خدمت تکمیل شد و درآمد به کیف پول اضافه شد",
      });
      onDone?.();
      router.refresh();
    } catch {
      toast({ tone: "error", title: "ارتباط با سرور برقرار نشد" });
    } finally {
      setLoading(null);
    }
  };

  if (status === "confirmed") {
    return (
      <Button size="sm" variant={compact ? "secondary" : "primary"} className={compact ? "mt-2 h-8 px-3 text-[11px]" : ""} loading={loading === "checkin"} onClick={() => void call("checkin")} icon={<LogIn className="size-3.5" aria-hidden />}>
        پذیرش (Check-in)
      </Button>
    );
  }
  if (status === "checked_in") {
    return (
      <Button size="sm" className={compact ? "mt-2 h-8 px-3 text-[11px]" : ""} loading={loading === "complete"} onClick={() => void call("complete")} icon={<CheckCircle2 className="size-3.5" aria-hidden />}>
        تکمیل خدمت
      </Button>
    );
  }
  return null;
}
