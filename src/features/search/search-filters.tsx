"use client";

import { useCallback, useState, useTransition } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { Filter, RotateCcw, Search, SlidersHorizontal, Star } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Toggle } from "@/components/ui/inputs";
import { cn, formatToman, toFa } from "@/lib/utils";

export type FilterOptions = {
  categories: { slug: string; name: string }[];
  cities: { city: string; count: number }[];
  districts: { city: string; district: string; count: number }[];
  priceBounds: { min: number; max: number };
};

const SORTS = [
  { value: "popular", label: "محبوب‌ترین" },
  { value: "rating", label: "بیشترین امتیاز" },
  { value: "cheapest", label: "ارزان‌ترین" },
  { value: "newest", label: "جدیدترین" },
];

export function SearchFilters({ options }: { options: FilterOptions }) {
  const router = useRouter();
  const pathname = usePathname();
  const params = useSearchParams();
  const [pending, startTransition] = useTransition();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [query, setQuery] = useState(params.get("q") ?? "");

  const current = useCallback((key: string) => params.get(key) ?? "", [params]);

  const push = useCallback(
    (updates: Record<string, string | null>) => {
      const next = new URLSearchParams(params.toString());
      for (const [key, value] of Object.entries(updates)) {
        if (value === null || value === "") next.delete(key);
        else next.set(key, value);
      }
      next.delete("page");
      startTransition(() => router.push(`${pathname}?${next.toString()}`, { scroll: false }));
    },
    [params, pathname, router],
  );

  const selectedCity = current("city");
  const districts = options.districts.filter(
    (item) => !selectedCity || item.city === selectedCity,
  );

  const activeCount = ["city", "district", "category", "minPrice", "maxPrice", "minRating", "availableToday"].filter(
    (key) => params.get(key),
  ).length;

  return (
    <div className="space-y-3">
      <form
        onSubmit={(event) => {
          event.preventDefault();
          push({ q: query });
        }}
        className="flex items-center gap-2 rounded-2xl border border-line bg-white p-2"
        role="search"
      >
        <span className="pr-2 text-primary">
          <Search className="size-4" aria-hidden />
        </span>
        <input
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          placeholder="نام سالن، خدمت یا محله را جست‌وجو کنید..."
          aria-label="جست‌وجوی سالن و خدمت"
          className="h-10 w-full bg-transparent text-sm text-ink outline-none placeholder:text-muted/80"
        />
        <Button type="submit" size="sm" loading={pending}>
          جستجو
        </Button>
        <button
          type="button"
          onClick={() => setMobileOpen((value) => !value)}
          className="relative flex size-9 items-center justify-center rounded-full border border-line text-ink lg:hidden"
          aria-label="فیلترها"
        >
          <SlidersHorizontal className="size-4" />
          {activeCount > 0 ? (
            <span className="absolute -right-1 -top-1 flex size-4 items-center justify-center rounded-full bg-primary text-[9px] text-white">
              {toFa(activeCount)}
            </span>
          ) : null}
        </button>
      </form>

      <div
        className={cn(
          "space-y-4 rounded-3xl border border-line bg-white p-4",
          mobileOpen ? "block" : "hidden lg:block",
        )}
      >
        <div className="flex items-center justify-between">
          <p className="flex items-center gap-2 text-[13px] font-bold text-ink">
            <Filter className="size-4 text-primary" aria-hidden />
            فیلترها
          </p>
          {activeCount > 0 ? (
            <button
              type="button"
              onClick={() =>
                push({
                  city: null,
                  district: null,
                  category: null,
                  minPrice: null,
                  maxPrice: null,
                  minRating: null,
                  availableToday: null,
                })
              }
              className="inline-flex items-center gap-1 text-[11px] text-primary hover:underline"
            >
              <RotateCcw className="size-3" aria-hidden />
              پاک کردن
            </button>
          ) : null}
        </div>

        <fieldset>
          <legend className="mb-2 text-[12px] font-medium text-ink">دسته‌بندی خدمت</legend>
          <div className="flex flex-wrap gap-1.5">
            {options.categories.map((category) => {
              const active = current("category") === category.slug;
              return (
                <button
                  key={category.slug}
                  type="button"
                  onClick={() => push({ category: active ? null : category.slug })}
                  className={cn(
                    "rounded-full border px-3 py-1.5 text-[11px] transition-colors",
                    active
                      ? "border-primary bg-primary text-white"
                      : "border-line text-ink hover:border-primary hover:text-primary",
                  )}
                >
                  {category.name}
                </button>
              );
            })}
          </div>
        </fieldset>

        <fieldset>
          <legend className="mb-2 text-[12px] font-medium text-ink">شهر</legend>
          <select
            value={selectedCity}
            onChange={(event) => push({ city: event.target.value, district: null })}
            className="h-10 w-full rounded-xl border border-line px-3 text-[12px] text-ink outline-none focus:border-primary"
            aria-label="انتخاب شهر"
          >
            <option value="">همه شهرها</option>
            {options.cities.map((item) => (
              <option key={item.city} value={item.city}>
                {item.city} ({toFa(item.count)})
              </option>
            ))}
          </select>

          {districts.length > 0 ? (
            <select
              value={current("district")}
              onChange={(event) => push({ district: event.target.value })}
              className="mt-2 h-10 w-full rounded-xl border border-line px-3 text-[12px] text-ink outline-none focus:border-primary"
              aria-label="انتخاب منطقه"
            >
              <option value="">همه مناطق</option>
              {districts.map((item) => (
                <option key={`${item.city}-${item.district}`} value={item.district}>
                  {item.district} ({toFa(item.count)})
                </option>
              ))}
            </select>
          ) : null}
        </fieldset>

        <fieldset>
          <legend className="mb-2 text-[12px] font-medium text-ink">
            بازه قیمت خدمات ({formatToman(options.priceBounds.min)} تا{" "}
            {formatToman(options.priceBounds.max)})
          </legend>
          <div className="flex items-center gap-2">
            <input
              type="number"
              inputMode="numeric"
              defaultValue={current("minPrice")}
              onBlur={(event) => push({ minPrice: event.target.value })}
              placeholder="از (تومان)"
              className="h-10 w-full rounded-xl border border-line px-3 text-[12px] outline-none focus:border-primary"
              aria-label="حداقل قیمت"
            />
            <input
              type="number"
              inputMode="numeric"
              defaultValue={current("maxPrice")}
              onBlur={(event) => push({ maxPrice: event.target.value })}
              placeholder="تا (تومان)"
              className="h-10 w-full rounded-xl border border-line px-3 text-[12px] outline-none focus:border-primary"
              aria-label="حداکثر قیمت"
            />
          </div>
        </fieldset>

        <fieldset>
          <legend className="mb-2 text-[12px] font-medium text-ink">حداقل امتیاز</legend>
          <div className="flex flex-wrap gap-1.5">
            {[4.8, 4.5, 4, 3.5].map((rating) => {
              const active = current("minRating") === String(rating);
              return (
                <button
                  key={rating}
                  type="button"
                  onClick={() => push({ minRating: active ? null : String(rating) })}
                  className={cn(
                    "inline-flex items-center gap-1 rounded-full border px-3 py-1.5 text-[11px] transition-colors",
                    active
                      ? "border-primary bg-primary text-white"
                      : "border-line text-ink hover:border-primary hover:text-primary",
                  )}
                >
                  <Star className={cn("size-3", active ? "fill-white" : "fill-[#F5B301] text-[#F5B301]")} aria-hidden />
                  {toFa(rating)} به بالا
                </button>
              );
            })}
          </div>
        </fieldset>

        <div className="flex items-center justify-between rounded-2xl bg-cream px-4 py-3">
          <span className="text-[12px] text-ink">فقط دارای زمان خالی امروز</span>
          <Toggle
            checked={current("availableToday") === "1"}
            onChange={(checked) => push({ availableToday: checked ? "1" : null })}
            label="فقط دارای زمان خالی امروز"
          />
        </div>

        <fieldset>
          <legend className="mb-2 text-[12px] font-medium text-ink">مرتب‌سازی</legend>
          <div className="flex flex-wrap gap-1.5">
            {SORTS.map((sort) => {
              const active = (current("sort") || "popular") === sort.value;
              return (
                <button
                  key={sort.value}
                  type="button"
                  onClick={() => push({ sort: sort.value })}
                  className={cn(
                    "rounded-full border px-3 py-1.5 text-[11px] transition-colors",
                    active
                      ? "border-primary bg-secondary-soft font-medium text-primary"
                      : "border-line text-ink hover:border-primary hover:text-primary",
                  )}
                >
                  {sort.label}
                </button>
              );
            })}
          </div>
        </fieldset>
      </div>
    </div>
  );
}
