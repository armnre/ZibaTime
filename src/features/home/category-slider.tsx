"use client";

import { useRef } from "react";
import Link from "next/link";
import { ChevronLeft, ChevronRight } from "lucide-react";

import { CategoryIconBubble } from "@/components/ui/category-icon";
import type { Category } from "@/db/schema";
import { toFa } from "@/lib/utils";

export function CategorySlider({
  categories,
  serviceCounts,
}: {
  categories: Category[];
  serviceCounts: Record<number, number>;
}) {
  const scroller = useRef<HTMLDivElement>(null);

  const scrollBy = (direction: 1 | -1) => {
    scroller.current?.scrollBy({ left: direction * 280, behavior: "smooth" });
  };

  return (
    <section id="categories" className="py-10" aria-labelledby="categories-heading">
      <div className="container-bt">
        <div className="mb-5 flex items-center justify-between gap-3">
          <div>
            <h2 id="categories-heading" className="text-lg font-bold text-ink sm:text-xl">
              دسته‌بندی خدمات
            </h2>
            <p className="mt-1 text-xs text-muted sm:text-[13px]">
              خدمت مورد نظرت را انتخاب کن و سالن‌های مرتبط را ببین
            </p>
          </div>
          <div className="flex items-center gap-2">
            <Link
              href="/?all=1#popular-salons"
              className="text-[13px] text-primary transition-colors hover:text-primary-hover"
            >
              مشاهده همه
            </Link>
            <button
              type="button"
              onClick={() => scrollBy(-1)}
              className="flex size-8 items-center justify-center rounded-full border border-line text-muted transition-colors hover:border-primary hover:text-primary"
              aria-label="قبلی"
            >
              <ChevronRight className="size-4" />
            </button>
            <button
              type="button"
              onClick={() => scrollBy(1)}
              className="flex size-8 items-center justify-center rounded-full border border-line text-muted transition-colors hover:border-primary hover:text-primary"
              aria-label="بعدی"
            >
              <ChevronLeft className="size-4" />
            </button>
          </div>
        </div>

        <div
          ref={scroller}
          className="no-scrollbar flex gap-4 overflow-x-auto pb-2"
          role="list"
        >
          {categories.map((category) => (
            <Link
              key={category.id}
              role="listitem"
              href={`/?q=${encodeURIComponent(category.name)}#popular-salons`}
              className="group flex w-[150px] shrink-0 flex-col items-center gap-3 rounded-2xl border border-line bg-white p-4 text-center transition-all duration-300 hover:-translate-y-1 hover:border-secondary hover:shadow-[0_18px_36px_-26px_rgba(214,51,132,0.7)]"
            >
              <span
                className="flex h-20 w-full items-center justify-center rounded-xl"
                style={{
                  backgroundImage: `linear-gradient(135deg, ${category.accentFrom}, ${category.accentTo}22)`,
                }}
              >
                <CategoryIconBubble
                  icon={category.icon}
                  from={category.accentFrom}
                  to={category.accentTo}
                  size="lg"
                />
              </span>
              <span className="text-[13px] font-medium text-ink group-hover:text-primary">
                {category.name}
              </span>
              <span className="text-[11px] text-muted">
                {toFa(serviceCounts[category.id] ?? 0)} خدمت فعال
              </span>
            </Link>
          ))}
        </div>
      </div>
    </section>
  );
}
