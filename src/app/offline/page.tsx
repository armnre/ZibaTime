import type { Metadata } from "next";
import { WifiOff } from "lucide-react";

import { LotusMark } from "@/components/brand/logo";

export const metadata: Metadata = {
  title: "بدون اینترنت",
  robots: { index: false, follow: false },
};

export default function OfflinePage() {
  return (
    <div className="flex min-h-[75vh] items-center justify-center bg-cream px-4 py-16">
      <div className="w-full max-w-lg rounded-3xl border border-line bg-white p-8 text-center sm:p-10 shadow-[0_24px_60px_-40px_rgba(152,77,110,0.8)]">
        <div className="relative mx-auto mb-2 w-fit">
          <LotusMark size={72} />
          <span className="absolute -bottom-2 -left-2 flex size-9 items-center justify-center rounded-full bg-white text-primary shadow-md">
            <WifiOff className="size-4" aria-hidden />
          </span>
        </div>
        <h1 className="mt-4 text-lg font-bold text-ink">اتصال اینترنت قطع است</h1>
        <p className="mt-2 text-[13px] leading-7 text-muted">
          نگران نباشید! صفحه‌های آخرین بار دیده‌شده در کش اپ ذخیره شده‌اند. با وصل‌شدن دوباره اینترنت،
          رزرو و جست‌وجوی زنده در دسترس خواهد بود.
        </p>
        {/* full reload on purpose: retries the network instead of client-side routing */}
        {/* eslint-disable-next-line @next/next/no-html-link-for-pages */}
        <a
          href="/"
          className="mt-6 inline-flex h-11 items-center rounded-full bg-primary px-6 text-[13px] font-medium text-white transition-colors hover:bg-primary-hover"
        >
          تلاش دوباره
        </a>
      </div>
    </div>
  );
}
