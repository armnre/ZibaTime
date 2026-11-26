import Image from "next/image";
import Link from "next/link";
import { BadgeCheck, ChevronLeft, MapPin, Phone } from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { RatingStars } from "@/components/ui/rating";
import { BookButton } from "@/features/salon/book-button";
import { ShareButton } from "@/features/salon/share-button";
import { FollowButton } from "@/features/salon/follow-button";
import { FavoriteButton } from "@/features/salons/favorite-button";
import type { Salon } from "@/db/schema";
import { toFa } from "@/lib/utils";

export function SalonHeader({ salon, serviceCount }: { salon: Salon; serviceCount: number }) {
  return (
    <section className="bg-cream pb-6">
      <div className="relative h-52 w-full overflow-hidden sm:h-64 lg:h-80">
        <Image
          src={salon.coverImage}
          alt={`کاور ${salon.name}`}
          fill
          priority
          sizes="100vw"
          className="object-cover"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-[#1f1f1f]/60 via-transparent to-transparent" />
        <FavoriteButton
          salonId={salon.id}
          salonName={salon.name}
          className="absolute left-4 top-4 size-10"
        />
      </div>

      <div className="container-bt">
        <nav className="flex items-center gap-1 py-3 text-[11px] text-muted" aria-label="مسیر صفحه">
          <Link href="/" className="hover:text-primary">
            صفحه اصلی
          </Link>
          <ChevronLeft className="size-3" aria-hidden />
          <Link href={`/?q=${encodeURIComponent(salon.city)}#popular-salons`} className="hover:text-primary">
            {salon.city}
          </Link>
          <ChevronLeft className="size-3" aria-hidden />
          <span className="text-ink">{salon.name}</span>
        </nav>

        <div className="-mt-14 flex flex-col gap-5 rounded-3xl border border-line bg-white p-5 shadow-[0_20px_45px_-32px_rgba(152,77,110,0.8)] sm:-mt-16 sm:flex-row sm:items-center sm:p-6">
          <div className="relative size-20 shrink-0 overflow-hidden rounded-2xl border-4 border-white bg-cream shadow-sm sm:size-24">
            <Image
              src={salon.logoImage ?? salon.coverImage}
              alt={`لوگوی ${salon.name}`}
              fill
              sizes="96px"
              className="object-cover"
            />
          </div>

          <div className="flex-1">
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="text-xl font-bold text-ink sm:text-2xl">{salon.name}</h1>
              {salon.isVerified ? (
                <Badge tone="success" icon={<BadgeCheck className="size-3" aria-hidden />}>
                  تأیید شده
                </Badge>
              ) : null}
              <Badge tone="primary">{toFa(serviceCount)} خدمت</Badge>
            </div>

            {salon.tagline ? (
              <p className="mt-1 text-[13px] text-muted">{salon.tagline}</p>
            ) : null}

            <div className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-2">
              <RatingStars value={salon.rating} count={salon.reviewCount} size="md" />
              <p className="flex items-center gap-1 text-[12px] text-muted">
                <MapPin className="size-3.5 text-primary" aria-hidden />
                {salon.city}، {salon.district}
              </p>
              {salon.phone ? (
                <a
                  href={`tel:${salon.phone}`}
                  className="flex items-center gap-1 text-[12px] text-muted transition-colors hover:text-primary"
                >
                  <Phone className="size-3.5 text-primary" aria-hidden />
                  {toFa(salon.phone)}
                </a>
              ) : null}
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <FollowButton salonId={salon.id} salonName={salon.name} />
            <ShareButton title={salon.name} slug={salon.slug} />
            <BookButton label="رزرو نوبت" />
          </div>
        </div>
      </div>
    </section>
  );
}
