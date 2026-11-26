import Image from "next/image";
import Link from "next/link";
import { BadgeCheck, MapPin } from "lucide-react";

import { Chip } from "@/components/ui/badge";
import { RatingStars } from "@/components/ui/rating";
import { FavoriteButton } from "@/features/salons/favorite-button";
import type { Salon } from "@/db/schema";

export function SalonCard({
  salon,
  tags,
  priority = false,
}: {
  salon: Salon;
  tags: string[];
  priority?: boolean;
}) {
  return (
    <article className="group flex h-full flex-col overflow-hidden rounded-2xl border border-line bg-white shadow-[0_10px_30px_-24px_rgba(152,77,110,0.6)] transition-all duration-300 hover:-translate-y-1 hover:shadow-[0_18px_40px_-24px_rgba(214,51,132,0.55)]">
      <div className="relative h-40 w-full overflow-hidden">
        <Link href={`/${salon.slug}`} aria-label={salon.name}>
          <Image
            src={salon.coverImage}
            alt={`نمای سالن ${salon.name}`}
            fill
            priority={priority}
            sizes="(max-width: 640px) 90vw, (max-width: 1024px) 45vw, 280px"
            className="object-cover transition-transform duration-500 group-hover:scale-105"
          />
        </Link>
        <FavoriteButton salonId={salon.id} salonName={salon.name} className="absolute left-3 top-3" />
        {salon.isVerified ? (
          <span className="absolute right-3 top-3 inline-flex items-center gap-1 rounded-full bg-white/90 px-2 py-1 text-[10px] font-medium text-primary backdrop-blur">
            <BadgeCheck className="size-3" aria-hidden />
            تأیید شده
          </span>
        ) : null}
      </div>

      <div className="flex flex-1 flex-col gap-2.5 p-4">
        <Link href={`/${salon.slug}`} className="text-[15px] font-bold text-ink hover:text-primary">
          {salon.name}
        </Link>

        <p className="flex items-center gap-1 text-[12px] text-muted">
          <MapPin className="size-3.5 text-primary/70" aria-hidden />
          {salon.city}، {salon.district}
        </p>

        <RatingStars value={salon.rating} count={salon.reviewCount} />

        <div className="flex flex-wrap gap-1.5">
          {tags.map((tag) => (
            <Chip key={tag}>{tag}</Chip>
          ))}
        </div>

        <Link
          href={`/${salon.slug}`}
          className="mt-auto inline-flex h-10 items-center justify-center rounded-full bg-primary text-[13px] font-medium text-white transition-colors hover:bg-primary-hover"
        >
          مشاهده خدمات
        </Link>
      </div>
    </article>
  );
}
