import { MapPin, Navigation } from "lucide-react";

import type { Salon } from "@/db/schema";
import { toFa } from "@/lib/utils";

export function MapCard({ salon }: { salon: Salon }) {
  const lat = salon.latitude ?? 35.7219;
  const lng = salon.longitude ?? 51.3347;
  const delta = 0.006;
  const bbox = `${lng - delta}%2C${lat - delta}%2C${lng + delta}%2C${lat + delta}`;
  const embedSrc = `https://www.openstreetmap.org/export/embed.html?bbox=${bbox}&layer=mapnik&marker=${lat}%2C${lng}`;
  const directions = `https://www.openstreetmap.org/?mlat=${lat}&mlon=${lng}#map=17/${lat}/${lng}`;

  return (
    <section
      id="map"
      className="scroll-mt-24 overflow-hidden rounded-3xl border border-line bg-white shadow-[0_16px_40px_-34px_rgba(152,77,110,0.7)]"
      aria-labelledby="map-heading"
    >
      <div className="flex items-center justify-between gap-3 p-5 pb-3 sm:p-6 sm:pb-3">
        <h2 id="map-heading" className="flex items-center gap-2 text-base font-bold text-ink">
          <span className="flex size-8 items-center justify-center rounded-full bg-secondary-soft text-primary">
            <MapPin className="size-4" aria-hidden />
          </span>
          نقشه و موقعیت
        </h2>
        <a
          href={directions}
          target="_blank"
          rel="noreferrer noopener"
          className="inline-flex h-9 items-center gap-1.5 rounded-full border border-line px-4 text-[12px] text-ink transition-colors hover:border-primary hover:text-primary"
        >
          <Navigation className="size-3.5" aria-hidden />
          مسیریابی
        </a>
      </div>

      <div className="px-5 pb-4 text-[12px] leading-6 text-muted sm:px-6">
        {salon.address}
        <span className="mx-2 text-line">|</span>
        عرض جغرافیایی {toFa(lat.toFixed(4))} · طول جغرافیایی {toFa(lng.toFixed(4))}
      </div>

      <iframe
        title={`نقشه موقعیت ${salon.name}`}
        src={embedSrc}
        loading="lazy"
        className="h-64 w-full border-0 sm:h-72"
        referrerPolicy="no-referrer-when-downgrade"
      />
    </section>
  );
}
