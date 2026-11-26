"use client";

import { useState, type FormEvent } from "react";
import { QrCode, Search } from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { toast } from "@/components/ui/toast";
import { AppointmentActions } from "@/features/business/appointment-actions";
import { formatJalali, formatToman, toFa } from "@/lib/utils";

type Detail = {
  appointment: { id: number; status: string; paymentStatus: string; startsAt: string; totalPrice: number; depositAmount: number; discountAmount: number; checkinCode: string | null };
  serviceName: string | null;
  staffName: string | null;
  customerName: string | null;
  customerPhone: string | null;
};

const STATUS: Record<string, { label: string; tone: "success" | "warning" | "danger" | "info" | "primary" }> = {
  pending: { label: "در انتظار پرداخت", tone: "warning" },
  confirmed: { label: "تأیید شده — آماده پذیرش", tone: "success" },
  checked_in: { label: "حاضر در سالن", tone: "info" },
  completed: { label: "انجام شده", tone: "primary" },
  cancelled: { label: "لغو شده", tone: "danger" },
  no_show: { label: "عدم مراجعه", tone: "danger" },
};

export function CheckinPanel() {
  const [code, setCode] = useState("");
  const [loading, setLoading] = useState(false);
  const [detail, setDetail] = useState<Detail | null>(null);

  const lookup = async (event?: FormEvent) => {
    event?.preventDefault();
    setLoading(true);
    try {
      // QR payload is "ZIBATIME|<code>|<id>" — accept the raw scan too
      const normalized = code.includes("|") ? code.split("|")[1] : code;
      const response = await fetch("/api/business/checkin", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ code: normalized }),
      });
      const json = (await response.json()) as { data?: Detail; error?: string };
      if (!response.ok || !json.data) {
        setDetail(null);
        toast({ tone: "error", title: json.error ?? "نوبت پیدا نشد" });
        return;
      }
      setDetail(json.data);
    } catch {
      toast({ tone: "error", title: "ارتباط با سرور برقرار نشد" });
    } finally {
      setLoading(false);
    }
  };

  const status = detail ? STATUS[detail.appointment.status] ?? STATUS.pending : null;
  const startsAt = detail ? new Date(detail.appointment.startsAt) : null;

  return (
    <div className="space-y-4">
      <form onSubmit={lookup} className="flex items-center gap-2 rounded-2xl border border-line bg-white p-2">
        <QrCode className="mr-2 size-5 text-primary" aria-hidden />
        <input
          value={code}
          onChange={(event) => setCode(event.target.value)}
          dir="ltr"
          placeholder="کد نوبت مشتری (مثلاً BT1A2B3C) یا اسکن QR"
          aria-label="کد نوبت"
          autoFocus
          className="h-10 w-full bg-transparent text-left text-sm uppercase outline-none"
        />
        <Button type="submit" size="sm" loading={loading} icon={<Search className="size-4" aria-hidden />}>
          جست‌وجو
        </Button>
      </form>

      {detail && status && startsAt ? (
        <div className="rounded-3xl border border-line bg-white p-5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <p className="text-[15px] font-bold text-ink">{detail.customerName ?? "مشتری"}</p>
              <p className="text-[12px] text-muted">{detail.customerPhone ? toFa(detail.customerPhone) : ""}</p>
            </div>
            <Badge tone={status.tone}>{status.label}</Badge>
          </div>
          <ul className="mt-4 grid gap-2 text-[12px] sm:grid-cols-2">
            <li className="rounded-xl bg-cream p-3"><span className="text-muted">خدمت: </span>{detail.serviceName}</li>
            <li className="rounded-xl bg-cream p-3"><span className="text-muted">متخصص: </span>{detail.staffName ?? "-"}</li>
            <li className="rounded-xl bg-cream p-3"><span className="text-muted">زمان: </span>{formatJalali(startsAt)} — {toFa(`${String(startsAt.getHours()).padStart(2, "0")}:${String(startsAt.getMinutes()).padStart(2, "0")}`)}</li>
            <li className="rounded-xl bg-cream p-3">
              <span className="text-muted">مبلغ: </span>{formatToman(detail.appointment.totalPrice - detail.appointment.discountAmount)}
              <span className="text-muted"> · بیعانه: </span>{formatToman(detail.appointment.depositAmount)}
              <span className="text-muted"> · مانده: </span>
              <b className="text-primary">{formatToman(Math.max(0, detail.appointment.totalPrice - detail.appointment.discountAmount - (detail.appointment.paymentStatus === "unpaid" ? 0 : detail.appointment.depositAmount)))}</b>
            </li>
          </ul>
          <div className="mt-4 flex items-center gap-2">
            <AppointmentActions id={detail.appointment.id} status={detail.appointment.status} onDone={() => void lookup()} />
            {detail.appointment.status === "pending" ? <p className="text-[12px] text-warning">بیعانه این نوبت هنوز پرداخت نشده است.</p> : null}
            {detail.appointment.status === "completed" ? <p className="text-[12px] text-success">این خدمت قبلاً تکمیل شده است.</p> : null}
          </div>
        </div>
      ) : null}
    </div>
  );
}
