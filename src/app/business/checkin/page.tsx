import type { Metadata } from "next";
import { QrCode } from "lucide-react";

import { CheckinPanel } from "@/features/business/checkin-panel";

export const metadata: Metadata = { title: "پذیرش نوبت", robots: { index: false, follow: false } };

export default function CheckinPage() {
  return (
    <section className="rounded-3xl border border-line bg-white p-6">
      <h1 className="flex items-center gap-2 text-base font-bold text-ink">
        <span className="flex size-8 items-center justify-center rounded-full bg-secondary-soft text-primary"><QrCode className="size-4" aria-hidden /></span>
        پذیرش و تکمیل خدمت
      </h1>
      <p className="mt-1 mb-5 text-[12px] leading-6 text-muted">
        کد نوبت روی صفحه تأییدیه مشتری (یا محتوای QR) را وارد کنید. با «پذیرش» وضعیت به «حاضر در سالن» و با «تکمیل خدمت» درآمد خالص به کیف پول شما اضافه می‌شود.
      </p>
      <CheckinPanel />
    </section>
  );
}
