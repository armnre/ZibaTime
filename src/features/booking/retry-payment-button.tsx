"use client";

import { useState } from "react";
import { CreditCard } from "lucide-react";

import { Button } from "@/components/ui/button";
import { toast } from "@/components/ui/toast";
import { formatToman } from "@/lib/utils";

export function RetryPaymentButton({
  appointmentId,
  amount,
}: {
  appointmentId: number;
  amount: number;
}) {
  const [loading, setLoading] = useState(false);

  const pay = async () => {
    setLoading(true);
    try {
      const response = await fetch("/api/payments/request", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ appointmentId }),
      });
      const json = (await response.json()) as { payUrl?: string; error?: string };
      if (!response.ok || !json.payUrl) {
        toast({ tone: "error", title: json.error ?? "اتصال به درگاه ناموفق بود" });
        return;
      }
      window.location.href = json.payUrl;
    } catch {
      toast({ tone: "error", title: "ارتباط با درگاه پرداخت برقرار نشد" });
    } finally {
      setLoading(false);
    }
  };

  return (
    <Button loading={loading} onClick={() => void pay()} icon={<CreditCard className="size-4" aria-hidden />}>
      پرداخت بیعانه {formatToman(amount)}
    </Button>
  );
}
