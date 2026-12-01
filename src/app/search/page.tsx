import type { Metadata } from "next";
import { Suspense } from "react";
import Link from "next/link";
import { MapPinned, SearchX } from "lucide-react";

import { SalonCardSkeleton } from "@/components/ui/skeleton";
import { SalonCard } from "@/features/salons/salon-card";
import { SearchFilters } from "@/features/search/search-filters";
import { searchQuerySchema } from "@/lib/validation";
import { getCategories, getCities, getDistricts, searchMarketplace } from "@/server/queries";
import { formatToman, toFa } from "@/lib/utils";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "جست‌وجوی سالن‌های زیبایی",
  description:
    "جست‌وجو و فیلتر سالن‌های زیبایی، آرایشگاه‌ها و کلینیک‌های زیبایی بر اساس شهر، منطقه، دسته خدمت، قیمت و امتیاز در زیبا تایم.",
  alternates: { canonical: "/search" },
};

type SearchPageProps = {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
};

export default async function SearchPage({ searchParams }: SearchPageProps) {
  const raw = await searchParams;
  const normalized = Object.fromEntries(
    Object.entries(raw)
      .map(([key, value]) => [key, Array.isArray(value) ? value[0] : value])
      .filter(([, value]) => value !== undefined && value !== ""),
  );
  const parsed = searchQuerySchema.safeParse(normalized);
  const filters = parsed.success ? parsed.data : {};

  const [categories, cities, districts, result] = await Promise.all([
    getCategories(),
    getCities(),
    getDistricts(),
    searchMarketplace({
      ...filters,
      availableToday: filters.availableToday === "1" || filters.availableToday === "true",
      perPage: 12,
    }),
  ]);

  const buildPageHref = (page: number) => {
    const params = new URLSearchParams();
    for (const [key, value] of Object.entries(normalized)) {
      if (typeof value === "string") params.set(key, value);
    }
    params.set("page", String(page));
    return `/search?${params.toString()}`;
  };

  const prices = result.items
    .map((item) => item.minPrice)
    .filter((price): price is number => typeof price === "number");

  return (
    <div className="bg-cream py-5 lg:py-8">
      <div className="container-bt">
        <header className="mb-5">
          <h1 className="text-xl font-bold text-ink sm:text-2xl">جست‌وجوی سالن‌های زیبایی</h1>
          <p className="mt-1 text-[12px] text-muted sm:text-[13px]">
            {toFa(result.total)} سالن فعال مطابق فیلترهای شما پیدا شد
          </p>
        </header>

        <div className="grid gap-5 lg:grid-cols-12">
          <aside className="lg:col-span-4 xl:col-span-3">
            <div className="lg:sticky lg:top-20">
              <Suspense fallback={<div className="h-96 rounded-3xl bg-white" />}>
                <SearchFilters
                  options={{
                    categories: categories.map((category) => ({
                      slug: category.slug,
                      name: category.name,
                    })),
                    cities,
                    districts,
                    priceBounds: {
                      min: prices.length ? Math.min(...prices) : 300000,
                      max: prices.length ? Math.max(...prices) : 5000000,
                    },
                  }}
                />
              </Suspense>
            </div>
          </aside>

          <section className="lg:col-span-8 xl:col-span-9">
            {result.items.length === 0 ? (
              <div className="flex flex-col items-center gap-3 rounded-3xl border border-dashed border-secondary bg-white py-16 text-center">
                <SearchX className="size-9 text-primary" aria-hidden />
                <p className="text-sm font-bold text-ink">نتیجه‌ای یافت نشد</p>
                <p className="max-w-sm text-[12px] leading-6 text-muted">
                  فیلترها را ساده‌تر کنید یا عبارت دیگری را جست‌وجو کنید. می‌توانید فیلتر «زمان
                  خالی امروز» را بردارید.
                </p>
                <Link
                  href="/search"
                  className="mt-1 inline-flex h-10 items-center rounded-full bg-primary px-5 text-[13px] text-white transition-colors hover:bg-primary-hover"
                >
                  نمایش همه سالن‌ها
                </Link>
              </div>
            ) : (
              <>
                <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 xl:grid-cols-3">
                  {result.items.map((item, index) => (
                    <div key={item.id} className="flex flex-col gap-1">
                      <SalonCard salon={item} tags={item.tags} priority={index < 3} />
                      {item.minPrice ? (
                        <p className="px-1 text-[11px] text-muted">
                          شروع قیمت خدمات از {formatToman(item.minPrice)} ·{" "}
                          {toFa(item.serviceCount)} خدمت
                        </p>
                      ) : null}
                    </div>
                  ))}
                </div>

                {result.pageCount > 1 ? (
                  <nav
                    className="mt-7 flex flex-wrap items-center justify-center gap-2"
                    aria-label="صفحه‌بندی نتایج"
                  >
                    {result.page > 1 ? (
                      <Link
                        href={buildPageHref(result.page - 1)}
                        className="inline-flex h-9 items-center rounded-full border border-line bg-white px-4 text-[12px] text-ink hover:border-primary hover:text-primary"
                      >
                        قبلی
                      </Link>
                    ) : null}

                    {Array.from({ length: result.pageCount }).map((_, index) => {
                      const page = index + 1;
                      const active = page === result.page;
                      return (
                        <Link
                          key={page}
                          href={buildPageHref(page)}
                          aria-current={active ? "page" : undefined}
                          className={
                            active
                              ? "inline-flex size-9 items-center justify-center rounded-full bg-primary text-[12px] font-medium text-white"
                              : "inline-flex size-9 items-center justify-center rounded-full border border-line bg-white text-[12px] text-ink hover:border-primary hover:text-primary"
                          }
                        >
                          {toFa(page)}
                        </Link>
                      );
                    })}

                    {result.page < result.pageCount ? (
                      <Link
                        href={buildPageHref(result.page + 1)}
                        className="inline-flex h-9 items-center rounded-full border border-line bg-white px-4 text-[12px] text-ink hover:border-primary hover:text-primary"
                      >
                        بعدی
                      </Link>
                    ) : null}
                  </nav>
                ) : null}

                <div className="mt-6 hidden overflow-hidden rounded-3xl border border-line bg-white xl:block">
                  <p className="flex items-center gap-2 px-5 py-3 text-[13px] font-medium text-ink">
                    <MapPinned className="size-4 text-primary" aria-hidden />
                    نقشه سالن‌های این نتیجه
                  </p>
                  <MapPreview items={result.items} />
                </div>
              </>
            )}
          </section>
        </div>
      </div>
    </div>
  );
}

function MapPreview({
  items,
}: {
  items: { id: number; latitude: number | null; longitude: number | null; name: string }[];
}) {
  const points = items.filter(
    (item): item is { id: number; latitude: number; longitude: number; name: string } =>
      typeof item.latitude === "number" && typeof item.longitude === "number",
  );
  if (points.length === 0) return null;

  const lats = points.map((point) => point.latitude);
  const lngs = points.map((point) => point.longitude);
  const pad = 0.05;
  const bbox = [
    Math.min(...lngs) - pad,
    Math.min(...lats) - pad,
    Math.max(...lngs) + pad,
    Math.max(...lats) + pad,
  ]
    .map((value) => value.toFixed(4))
    .join("%2C");
  const marker = `${points[0].latitude}%2C${points[0].longitude}`;

  return (
    <iframe
      title="نقشه نتایج جست‌وجو"
      loading="lazy"
      className="h-72 w-full border-0"
      src={`https://www.openstreetmap.org/export/embed.html?bbox=${bbox}&layer=mapnik&marker=${marker}`}
      referrerPolicy="no-referrer-when-downgrade"
    />
  );
}
