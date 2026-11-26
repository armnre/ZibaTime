import Link from "next/link";
import { Home, Search } from "lucide-react";

import { LotusMark } from "@/components/brand/logo";
import { toFa } from "@/lib/utils";

export default function NotFound() {
  return (
    <div className="flex min-h-[70vh] items-center justify-center bg-cream px-4 py-16">
      <div className="w-full max-w-lg rounded-3xl border border-line bg-white p-10 text-center shadow-[0_24px_60px_-40px_rgba(152,77,110,0.8)]">
        <div className="mx-auto mb-5 flex size-20 items-center justify-center rounded-full bg-secondary-soft">
          <LotusMark size={48} />
        </div>
        <p className="text-4xl font-bold text-primary">{toFa(404)}</p>
        <h1 className="mt-3 text-lg font-bold text-ink">این صفحه در زیبا تایم پیدا نشد</h1>
        <p className="mt-2 text-[13px] leading-7 text-muted">
          شاید آدرس کسب‌وکار تغییر کرده یا صفحه حذف شده باشد. می‌توانید از صفحه اصلی، سالن مورد نظر
          خود را جست‌وجو کنید.
        </p>
        <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
          <Link
            href="/"
            className="inline-flex h-11 items-center gap-2 rounded-full bg-primary px-6 text-[13px] font-medium text-white transition-colors hover:bg-primary-hover"
          >
            <Home className="size-4" aria-hidden />
            بازگشت به صفحه اصلی
          </Link>
          <Link
            href="/?all=1#popular-salons"
            className="inline-flex h-11 items-center gap-2 rounded-full border border-line px-6 text-[13px] text-ink transition-colors hover:border-primary hover:text-primary"
          >
            <Search className="size-4" aria-hidden />
            دیدن همه سالن‌ها
          </Link>
        </div>
      </div>
    </div>
  );
}
