import Link from "next/link";
import { MapPin } from "lucide-react";

import { toFa } from "@/lib/utils";

export function Districts({
  districts,
}: {
  districts: { city: string; district: string; count: number }[];
}) {
  if (districts.length === 0) return null;

  return (
    <section id="districts" className="scroll-mt-20 bg-cream py-10" aria-labelledby="districts-heading">
      <div className="container-bt">
        <div className="mb-5">
          <h2 id="districts-heading" className="text-lg font-bold text-ink sm:text-xl">
            مناطق پرطرفدار
          </h2>
          <p className="mt-1 text-xs text-muted sm:text-[13px]">
            نزدیک‌ترین سالن‌ها به محله خودت را ببین
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          {districts.map((item) => (
            <Link
              key={`${item.city}-${item.district}`}
              href={`/?q=${encodeURIComponent(item.district)}#popular-salons`}
              className="inline-flex items-center gap-2 rounded-full border border-line bg-white px-4 py-2 text-[13px] text-ink transition-colors hover:border-primary hover:text-primary"
            >
              <MapPin className="size-3.5 text-primary" aria-hidden />
              {item.city}، {item.district}
              <span className="rounded-full bg-secondary-soft px-2 py-0.5 text-[11px] text-primary">
                {toFa(item.count)}
              </span>
            </Link>
          ))}
        </div>
      </div>
    </section>
  );
}
