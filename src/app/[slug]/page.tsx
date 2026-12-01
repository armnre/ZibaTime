import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { CalendarClock, Clock, Radio, Wallet } from "lucide-react";

import { Gallery } from "@/features/salon/gallery";
import { MapCard } from "@/features/salon/map-card";
import { SalonHeader } from "@/features/salon/salon-header";
import {
  AboutSection,
  ReviewsSection,
  ServicesSection,
  StaffSection,
} from "@/features/salon/salon-sections";
import { BookButton } from "@/features/salon/book-button";
import { BookingHost } from "@/features/booking/booking-host";
import { StoryRail } from "@/features/stories/story-rail";
import { serializeStory } from "@/features/stories/types";
import { getSalonBySlug } from "@/server/queries";
import { listSalonReviews } from "@/server/reviews";
import { Suspense } from "react";
import type { WorkingHour } from "@/db/schema";
import { formatToman, toFa, WEEK_DAYS_FA } from "@/lib/utils";

export const dynamic = "force-dynamic";

type PageProps = {
  params: Promise<{ slug: string }>;
  searchParams: Promise<{ reviews?: string; book?: string }>;
};

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { slug } = await params;
  const detail = await getSalonBySlug(slug);

  if (!detail) {
    return { title: "کسب‌وکار پیدا نشد" };
  }

  const { salon } = detail;
  const description =
    salon.tagline ??
    `${salon.name} در ${salon.city}، ${salon.district} — رزرو آنلاین نوبت خدمات زیبایی در زیبا تایم.`;

  return {
    title: `${salon.name} | رزرو نوبت در ${salon.city}`,
    description,
    alternates: { canonical: `/${salon.slug}` },
    openGraph: {
      type: "profile",
      title: `${salon.name} — زیبا تایم`,
      description,
      url: `/${salon.slug}`,
      images: [{ url: salon.coverImage, alt: salon.name }],
      locale: "fa_IR",
    },
    twitter: {
      card: "summary_large_image",
      title: `${salon.name} — زیبا تایم`,
      description,
      images: [salon.coverImage],
    },
  };
}

export default async function SalonPage({ params, searchParams }: PageProps) {
  const [{ slug }, query] = await Promise.all([params, searchParams]);
  const detail = await getSalonBySlug(slug);

  if (!detail) notFound();

  const { salon, services, staff, stories } = detail;
  const reviewPage = Math.max(1, Number(query.reviews ?? 1) || 1);
  const reviewData = await listSalonReviews(salon.id, reviewPage);
  const hours = (salon.workingHours ?? []) as WorkingHour[];
  const todayName = WEEK_DAYS_FA[(new Date().getDay() + 1) % 7];
  const todayHours = hours.find((hour) => hour.day === todayName);
  const cheapest = services.reduce(
    (min, service) => (service.price < min ? service.price : min),
    services[0]?.price ?? 0,
  );

  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "BeautySalon",
    name: salon.name,
    description: salon.description,
    image: salon.coverImage,
    telephone: salon.phone,
    address: {
      "@type": "PostalAddress",
      addressLocality: salon.city,
      addressRegion: salon.district,
      streetAddress: salon.address,
      addressCountry: "IR",
    },
    geo:
      salon.latitude && salon.longitude
        ? { "@type": "GeoCoordinates", latitude: salon.latitude, longitude: salon.longitude }
        : undefined,
    aggregateRating: {
      "@type": "AggregateRating",
      ratingValue: salon.rating,
      reviewCount: salon.reviewCount,
    },
  };

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />

      <Suspense fallback={null}>
        <BookingHost
          salonId={salon.id}
          salonSlug={salon.slug}
          salonName={salon.name}
          depositPercent={salon.depositPercent}
          services={services.map((service) => ({
            id: service.id,
            name: service.name,
            price: service.price,
            durationMinutes: service.durationMinutes,
            categoryName: service.categoryName,
          }))}
          staff={staff.map((member) => ({
            id: member.id,
            name: member.name,
            specialty: member.specialty,
            avatarUrl: member.avatarUrl,
          }))}
        />
      </Suspense>

      <SalonHeader salon={salon} serviceCount={services.length} />

      <div className="container-bt pb-14">
        {stories.length > 0 ? (
          <div className="mb-6 rounded-3xl border border-line bg-white p-5">
            <div className="mb-3 flex items-center gap-2">
              <span className="flex size-8 items-center justify-center rounded-full bg-secondary-soft text-primary">
                <Radio className="size-4" aria-hidden />
              </span>
              <div>
                <h2 className="text-base font-bold text-ink">استوری‌های فعال</h2>
                <p className="text-[11px] text-muted">
                  {toFa(stories.length)} استوری منتشر شده در ۲۴ ساعت گذشته
                </p>
              </div>
            </div>
            <StoryRail
              compact
              groups={[
                {
                  salonId: salon.id,
                  salonSlug: salon.slug,
                  salonName: salon.name,
                  salonAvatar: salon.logoImage ?? salon.coverImage,
                  stories: stories.map(serializeStory),
                },
              ]}
            />
          </div>
        ) : null}

        <div className="grid gap-5 lg:grid-cols-12">
          <div className="space-y-5 lg:col-span-8">
            <AboutSection salon={salon} />
            <ServicesSection services={services} />
            <StaffSection staff={staff} />
            <Gallery images={salon.gallery ?? []} salonName={salon.name} />
            <ReviewsSection
              reviews={reviewData.items}
              rating={salon.rating}
              reviewCount={salon.reviewCount}
              page={reviewData.page}
              pageCount={reviewData.pageCount}
              slug={salon.slug}
            />
            <MapCard salon={salon} />
          </div>

          <aside className="lg:col-span-4">
            <div className="sticky top-20 space-y-4 rounded-3xl border border-line bg-white p-5 shadow-[0_16px_40px_-34px_rgba(152,77,110,0.7)]">
              <h2 className="flex items-center gap-2 text-base font-bold text-ink">
                <CalendarClock className="size-4 text-primary" aria-hidden />
                رزرو سریع نوبت
              </h2>

              <div className="rounded-2xl bg-cream p-4 text-[12px] text-muted">
                <p className="flex items-center justify-between">
                  <span>امروز ({todayName})</span>
                  <span className={todayHours?.closed ? "text-danger" : "text-success"}>
                    {todayHours
                      ? todayHours.closed
                        ? "تعطیل"
                        : `${toFa(todayHours.open ?? "")} تا ${toFa(todayHours.close ?? "")}`
                      : "نامشخص"}
                  </span>
                </p>
                <p className="mt-2 flex items-center justify-between">
                  <span>شروع قیمت خدمات</span>
                  <span className="font-medium text-primary">{formatToman(cheapest)}</span>
                </p>
                <p className="mt-2 flex items-center justify-between">
                  <span>بیعانه رزرو</span>
                  <span>
                    {salon.depositPercent > 0 ? `${toFa(salon.depositPercent)}٪ مبلغ خدمت` : "بدون بیعانه"}
                  </span>
                </p>
              </div>

              <BookButton label="رزرو نوبت" className="w-full" />

              <ul className="space-y-2 text-[11px] text-muted">
                <li className="flex items-center gap-2">
                  <Clock className="size-3.5 text-primary" aria-hidden />
                  انتخاب متخصص و ساعت دقیق در فاز ۲
                </li>
                <li className="flex items-center gap-2">
                  <Wallet className="size-3.5 text-primary" aria-hidden />
                  پرداخت امن و بیعانه قابل بازگشت
                </li>
              </ul>
            </div>
          </aside>
        </div>
      </div>
      <div className="fixed inset-x-0 bottom-[calc(4rem+env(safe-area-inset-bottom))] z-[70] border-t border-line/80 bg-white/90 px-4 py-2.5 backdrop-blur-xl lg:hidden">
        <div className="mx-auto flex max-w-lg items-center gap-3">
          <div className="min-w-0 flex-1">
            <p className="truncate text-[13px] font-bold text-ink">{salon.name}</p>
            <p className="truncate text-[11px] text-muted">انتخاب خدمت، متخصص و زمان در چند ثانیه</p>
          </div>
          <BookButton label="رزرو نوبت" className="h-11 shrink-0 px-6 shadow-[0_10px_24px_-14px_rgba(214,51,132,0.9)]" />
        </div>
      </div>
      <div className="h-16 lg:hidden" aria-hidden />
    </>
  );
}
