import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { WifiOff } from "lucide-react";

import { LotusMark } from "@/components/brand/logo";

export const metadata: Metadata = {
  title: "بدون اینترنت",
  robots: { index: false, follow: false },
};

export default function OfflinePage() {
  return (
    <div className="flex min-h-[75vh] items-center justify-center bg-cream px-4 py-16">
      <div className="w-full max-w-lg rounded-3xl border border-line bg-white p-10 text-center shadow-[0_24px_60px_-40px_rgba(152,77,110,0.8)]">
        <div className="mx-auto mb-5 flex size-20 items-center justify-center rounded-full bg-secondary-soft text-primary">
          <WifiOff className="size-9" aria-hidden />
        </div>
        <LotusMark size={44} className="mx-auto" />
        <h1 className="mt-4 text-lg font-bold text-ink">اتصال اینترنت قطع است</h1>
        <p className="mt-2 text-[13px] leading-7 text-muted">
          نگران نباشید! صفحه‌های آخرین بار دیده‌شده در کش اپ ذخیره شده‌اند. با وصل‌شدن دوباره اینترنت،
          رزرو و جست‌وجوی زنده در دسترس خواهد بود.
        </p>
        <div className="relative mx-auto mt-6 h-40 w-40 overflow-hidden rounded-3xl">
          <Image src="/icons/screenshot-tall.png" alt="زیبا تایم" fill sizes="160px" className="object-cover" />
        </div>
        <Link
          href="/"
          className="mt-6 inline-flex h-11 items-center rounded-full bg-primary px-6 text-[13px] font-medium text-white transition-colors hover:bg-primary-hover"
        >
          تلاش دوباره
        </Link>
      </div>
    </div>
  );
}
