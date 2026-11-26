import Link from "next/link";
import { SearchX } from "lucide-react";

import { SalonCard } from "@/features/salons/salon-card";
import type { Salon } from "@/db/schema";
import { toFa } from "@/lib/utils";

export function PopularSalons({
  salons,
  tagMap,
  isFiltered,
  query,
  city,
}: {
  salons: Salon[];
  tagMap: Record<number, string[]>;
  isFiltered: boolean;
  query?: string;
  city?: string;
}) {
  const heading = isFiltered ? "نتیجه جست‌وجو" : "سالن‌های محبوب";
  const subtitle = isFiltered
    ? `${toFa(salons.length)} سالن برای ${[query, city].filter(Boolean).join(" در ") || "جست‌وجوی شما"} پیدا شد`
    : "برترین سالن‌ها با بیشترین رضایت مشتریان";

  return (
    <section id="popular-salons" className="scroll-mt-20 bg-white py-10" aria-labelledby="salons-heading">
      <div className="container-bt">
        <div className="mb-5 flex items-end justify-between gap-3">
          <div>
            <h2 id="salons-heading" className="text-lg font-bold text-ink sm:text-xl">
              {heading}
            </h2>
            <p className="mt-1 text-xs text-muted sm:text-[13px]">{subtitle}</p>
          </div>
          <Link
            href={isFiltered ? "/#popular-salons" : "/?all=1#popular-salons"}
            className="shrink-0 text-[13px] text-primary transition-colors hover:text-primary-hover"
          >
            {isFiltered ? "پاک کردن فیلتر" : "مشاهده همه"}
          </Link>
        </div>

        {salons.length === 0 ? (
          <div className="flex flex-col items-center gap-3 rounded-2xl border border-dashed border-secondary bg-cream py-14 text-center">
            <SearchX className="size-8 text-primary" aria-hidden />
            <p className="text-sm font-medium text-ink">سالنی با این مشخصات پیدا نشد</p>
            <p className="text-xs text-muted">عبارت دیگری را امتحان کنید یا فیلتر شهر را بردارید.</p>
            <Link
              href="/#popular-salons"
              className="mt-1 inline-flex h-9 items-center rounded-full bg-primary px-5 text-[13px] text-white transition-colors hover:bg-primary-hover"
            >
              نمایش همه سالن‌ها
            </Link>
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {salons.map((salon, index) => (
              <SalonCard
                key={salon.id}
                salon={salon}
                tags={tagMap[salon.id] ?? []}
                priority={index < 2}
              />
            ))}
          </div>
        )}
      </div>
    </section>
  );
}
