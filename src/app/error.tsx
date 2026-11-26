"use client";

import { useEffect } from "react";
import Link from "next/link";
import { Home, RotateCcw, TriangleAlert } from "lucide-react";

export default function GlobalError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error("Beauty Time runtime error:", error);
  }, [error]);

  return (
    <div className="flex min-h-[70vh] items-center justify-center bg-cream px-4 py-16">
      <div className="w-full max-w-lg rounded-3xl border border-line bg-white p-10 text-center shadow-[0_24px_60px_-40px_rgba(152,77,110,0.8)]">
        <div className="mx-auto mb-5 flex size-16 items-center justify-center rounded-full bg-danger-soft text-danger">
          <TriangleAlert className="size-7" aria-hidden />
        </div>
        <h1 className="text-lg font-bold text-ink">مشکلی پیش آمد</h1>
        <p className="mt-2 text-[13px] leading-7 text-muted">
          در نمایش این بخش خطایی رخ داد. لطفاً دوباره تلاش کنید؛ اگر مشکل ادامه داشت با پشتیبانی
          زیبا تایم در تماس باشید.
        </p>
        {error.digest ? (
          <p className="mt-2 text-[11px] text-muted/70">کد خطا: {error.digest}</p>
        ) : null}
        <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
          <button
            type="button"
            onClick={reset}
            className="inline-flex h-11 items-center gap-2 rounded-full bg-primary px-6 text-[13px] font-medium text-white transition-colors hover:bg-primary-hover"
          >
            <RotateCcw className="size-4" aria-hidden />
            تلاش دوباره
          </button>
          <Link
            href="/"
            className="inline-flex h-11 items-center gap-2 rounded-full border border-line px-6 text-[13px] text-ink transition-colors hover:border-primary hover:text-primary"
          >
            <Home className="size-4" aria-hidden />
            صفحه اصلی
          </Link>
        </div>
      </div>
    </div>
  );
}
