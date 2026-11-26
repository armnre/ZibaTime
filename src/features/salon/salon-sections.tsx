import Image from "next/image";
import Link from "next/link";
import { Clock, Info, Quote, Sparkles, Star, Users } from "lucide-react";

import { Chip } from "@/components/ui/badge";
import { RatingStars } from "@/components/ui/rating";
import { BookButton } from "@/features/salon/book-button";
import type { Salon, Staff, WorkingHour } from "@/db/schema";
import type { ReviewWithAuthor, ServiceWithCategory } from "@/server/queries";
import { formatDuration, formatToman, relativeTimeFa, toFa } from "@/lib/utils";

export function SectionCard({
  id,
  title,
  icon,
  children,
  action,
}: {
  id: string;
  title: string;
  icon: React.ReactNode;
  children: React.ReactNode;
  action?: React.ReactNode;
}) {
  return (
    <section
      id={id}
      className="scroll-mt-24 rounded-3xl border border-line bg-white p-5 shadow-[0_16px_40px_-34px_rgba(152,77,110,0.7)] sm:p-6"
      aria-labelledby={`${id}-heading`}
    >
      <div className="mb-4 flex items-center justify-between gap-3">
        <h2 id={`${id}-heading`} className="flex items-center gap-2 text-base font-bold text-ink">
          <span className="flex size-8 items-center justify-center rounded-full bg-secondary-soft text-primary">
            {icon}
          </span>
          {title}
        </h2>
        {action}
      </div>
      {children}
    </section>
  );
}

export function AboutSection({ salon }: { salon: Salon }) {
  const hours = (salon.workingHours ?? []) as WorkingHour[];

  return (
    <SectionCard id="about" title="درباره کسب‌وکار" icon={<Info className="size-4" aria-hidden />}>
      <p className="text-[13px] leading-7 text-muted">{salon.description}</p>

      <div className="mt-5 grid gap-5 md:grid-cols-2">
        <div>
          <h3 className="mb-2 flex items-center gap-2 text-[13px] font-medium text-ink">
            <Clock className="size-4 text-primary" aria-hidden />
            ساعات کاری
          </h3>
          <ul className="divide-y divide-line/70 overflow-hidden rounded-2xl border border-line">
            {hours.map((hour) => (
              <li
                key={hour.day}
                className="flex items-center justify-between px-4 py-2 text-[12px]"
              >
                <span className="text-ink">{hour.day}</span>
                <span className={hour.closed ? "text-danger" : "text-muted"}>
                  {hour.closed ? "تعطیل" : `${toFa(hour.open ?? "")} تا ${toFa(hour.close ?? "")}`}
                </span>
              </li>
            ))}
          </ul>
        </div>

        <div>
          <h3 className="mb-2 flex items-center gap-2 text-[13px] font-medium text-ink">
            <Sparkles className="size-4 text-primary" aria-hidden />
            امکانات
          </h3>
          <div className="flex flex-wrap gap-2">
            {(salon.amenities ?? []).map((amenity) => (
              <Chip key={amenity} className="bg-secondary-soft text-primary">
                {amenity}
              </Chip>
            ))}
          </div>
        </div>
      </div>
    </SectionCard>
  );
}

export function ServicesSection({ services }: { services: ServiceWithCategory[] }) {
  const grouped = services.reduce<Record<string, ServiceWithCategory[]>>((acc, service) => {
    const key = service.categoryName ?? "سایر خدمات";
    (acc[key] ??= []).push(service);
    return acc;
  }, {});

  return (
    <SectionCard
      id="services"
      title="خدمات و قیمت‌ها"
      icon={<Sparkles className="size-4" aria-hidden />}
      action={<span className="text-[11px] text-muted">{toFa(services.length)} خدمت فعال</span>}
    >
      <div className="space-y-6">
        {Object.entries(grouped).map(([category, items]) => (
          <div key={category}>
            <h3 className="mb-3 inline-flex items-center gap-2 rounded-full bg-cream px-3 py-1 text-[12px] font-medium text-accent">
              {category}
            </h3>
            <ul className="grid gap-3 md:grid-cols-2">
              {items.map((service) => (
                <li
                  key={service.id}
                  className="flex flex-col gap-3 rounded-2xl border border-line p-4 transition-colors hover:border-secondary"
                >
                  <div>
                    <p className="text-[13px] font-medium text-ink">{service.name}</p>
                    {service.description ? (
                      <p className="mt-1 text-[11px] leading-5 text-muted">{service.description}</p>
                    ) : null}
                  </div>
                  <div className="flex items-center justify-between gap-2">
                    <div className="text-[12px]">
                      <p className="font-medium text-primary">{formatToman(service.price)}</p>
                      <p className="mt-0.5 flex items-center gap-1 text-[11px] text-muted">
                        <Clock className="size-3" aria-hidden />
                        {formatDuration(service.durationMinutes)}
                      </p>
                    </div>
                    <BookButton serviceId={service.id} label="رزرو" size="sm" />
                  </div>
                </li>
              ))}
            </ul>
          </div>
        ))}
      </div>
    </SectionCard>
  );
}

export function StaffSection({ staff }: { staff: Staff[] }) {
  if (staff.length === 0) return null;

  return (
    <SectionCard id="staff" title="متخصص‌ها" icon={<Users className="size-4" aria-hidden />}>
      <ul className="grid grid-cols-2 gap-4 sm:grid-cols-3">
        {staff.map((member) => (
          <li
            key={member.id}
            className="flex flex-col items-center gap-2 rounded-2xl border border-line p-4 text-center transition-colors hover:border-secondary"
          >
            <span className="relative size-16 overflow-hidden rounded-full border-2 border-secondary">
              <Image
                src={member.avatarUrl ?? "/images/staff/staff-1.jpg"}
                alt={member.name}
                fill
                sizes="64px"
                className="object-cover"
              />
            </span>
            <p className="text-[13px] font-medium text-ink">{member.name}</p>
            <p className="text-[11px] text-muted">{member.specialty}</p>
            <p className="flex items-center gap-1 text-[11px] text-accent">
              <Star className="size-3 fill-[#F5B301] text-[#F5B301]" aria-hidden />
              {toFa(member.rating.toFixed(1))} · {toFa(member.experienceYears)} سال تجربه
            </p>
          </li>
        ))}
      </ul>
      <p className="mt-4 text-center text-[11px] text-muted">
        پروفایل کامل متخصص‌ها و انتخاب متخصص هنگام رزرو، در فاز ۲ فعال می‌شود.
      </p>
    </SectionCard>
  );
}

export function ReviewsSection({
  reviews,
  rating,
  reviewCount,
  page = 1,
  pageCount = 1,
  slug,
}: {
  reviews: (ReviewWithAuthor & { staffName?: string | null })[];
  rating: number;
  reviewCount: number;
  page?: number;
  pageCount?: number;
  slug?: string;
}) {
  return (
    <SectionCard
      id="reviews"
      title="نظرات و امتیازها"
      icon={<Quote className="size-4" aria-hidden />}
      action={<RatingStars value={rating} count={reviewCount} />}
    >
      {reviews.length === 0 ? (
        <p className="rounded-2xl border border-dashed border-secondary bg-cream p-6 text-center text-[12px] text-muted">
          هنوز نظری ثبت نشده است.
        </p>
      ) : (
        <ul className="space-y-3">
          {reviews.map((review) => (
            <li key={review.id} className="rounded-2xl border border-line p-4">
              <div className="mb-2 flex items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <span className="flex size-9 items-center justify-center rounded-full bg-secondary-soft text-[12px] font-medium text-primary">
                    {review.authorName.slice(0, 1)}
                  </span>
                  <div>
                    <p className="text-[13px] font-medium text-ink">{review.authorName}</p>
                    <p className="text-[11px] text-muted">
                      {relativeTimeFa(review.createdAt)}
                      {review.staffName ? ` · متخصص: ${review.staffName}` : ""}
                    </p>
                  </div>
                </div>
                <RatingStars value={review.rating} showValue={false} />
              </div>
              <p className="text-[12px] leading-6 text-muted">{review.comment}</p>
            </li>
          ))}
        </ul>
      )}
      {pageCount > 1 && slug ? (
        <nav className="mt-4 flex items-center justify-center gap-2" aria-label="صفحه‌بندی نظرات">
          {Array.from({ length: pageCount }).map((_, index) => {
            const target = index + 1;
            return (
              <Link
                key={target}
                href={`/${slug}?reviews=${target}#reviews`}
                aria-current={target === page ? "page" : undefined}
                className={
                  target === page
                    ? "flex size-8 items-center justify-center rounded-full bg-primary text-[12px] text-white"
                    : "flex size-8 items-center justify-center rounded-full border border-line text-[12px] text-ink hover:border-primary"
                }
              >
                {toFa(target)}
              </Link>
            );
          })}
        </nav>
      ) : null}
      <p className="mt-4 text-center text-[11px] text-muted">
        نظرات فقط توسط مشتریانی ثبت می‌شوند که خدمت را واقعاً دریافت کرده‌اند.
      </p>
    </SectionCard>
  );
}
