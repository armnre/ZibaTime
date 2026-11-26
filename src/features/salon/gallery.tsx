"use client";

import { useState } from "react";
import Image from "next/image";
import { ChevronLeft, ChevronRight, ImageIcon, X } from "lucide-react";

import { toFa } from "@/lib/utils";

export function Gallery({ images, salonName }: { images: string[]; salonName: string }) {
  const [activeIndex, setActiveIndex] = useState<number | null>(null);

  if (images.length === 0) return null;

  const close = () => setActiveIndex(null);
  const next = () => setActiveIndex((index) => (index === null ? null : (index + 1) % images.length));
  const prev = () =>
    setActiveIndex((index) => (index === null ? null : (index - 1 + images.length) % images.length));

  return (
    <section
      id="gallery"
      className="scroll-mt-24 rounded-3xl border border-line bg-white p-5 shadow-[0_16px_40px_-34px_rgba(152,77,110,0.7)] sm:p-6"
      aria-labelledby="gallery-heading"
    >
      <div className="mb-4 flex items-center justify-between gap-3">
        <h2 id="gallery-heading" className="flex items-center gap-2 text-base font-bold text-ink">
          <span className="flex size-8 items-center justify-center rounded-full bg-secondary-soft text-primary">
            <ImageIcon className="size-4" aria-hidden />
          </span>
          گالری و نمونه‌کار
        </h2>
        <span className="text-[11px] text-muted">{toFa(images.length)} تصویر</span>
      </div>

      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
        {images.map((image, index) => (
          <button
            key={image + index}
            type="button"
            onClick={() => setActiveIndex(index)}
            className="group relative h-28 overflow-hidden rounded-2xl sm:h-32"
            aria-label={`بزرگ‌نمایی تصویر ${toFa(index + 1)} از ${salonName}`}
          >
            <Image
              src={image}
              alt={`نمونه‌کار ${salonName} - تصویر ${toFa(index + 1)}`}
              fill
              sizes="(max-width: 640px) 45vw, 240px"
              className="object-cover transition-transform duration-500 group-hover:scale-110"
            />
          </button>
        ))}
      </div>

      {activeIndex !== null ? (
        <div
          className="fixed inset-0 z-[110] flex items-center justify-center bg-[#1f1f1f]/90 p-4"
          role="dialog"
          aria-modal="true"
          aria-label="نمایش تصویر"
          onClick={close}
        >
          <button
            type="button"
            onClick={close}
            className="absolute left-4 top-4 flex size-10 items-center justify-center rounded-full bg-white/10 text-white hover:bg-white/20"
            aria-label="بستن"
          >
            <X className="size-5" />
          </button>
          <button
            type="button"
            onClick={(event) => {
              event.stopPropagation();
              prev();
            }}
            className="absolute right-4 flex size-10 items-center justify-center rounded-full bg-white/10 text-white hover:bg-white/20"
            aria-label="تصویر قبلی"
          >
            <ChevronRight className="size-5" />
          </button>
          <button
            type="button"
            onClick={(event) => {
              event.stopPropagation();
              next();
            }}
            className="absolute left-4 bottom-1/2 flex size-10 items-center justify-center rounded-full bg-white/10 text-white hover:bg-white/20"
            aria-label="تصویر بعدی"
          >
            <ChevronLeft className="size-5" />
          </button>
          <div
            className="relative h-[70vh] w-full max-w-3xl overflow-hidden rounded-3xl"
            onClick={(event) => event.stopPropagation()}
          >
            <Image
              src={images[activeIndex]}
              alt={`نمونه‌کار ${salonName}`}
              fill
              sizes="90vw"
              className="object-contain"
            />
          </div>
        </div>
      ) : null}
    </section>
  );
}
