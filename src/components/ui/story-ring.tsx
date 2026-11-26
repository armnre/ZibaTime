"use client";

import Image from "next/image";

import { cn } from "@/lib/utils";

export function StoryRing({
  image,
  label,
  hint,
  active = true,
  size = 76,
  onClick,
  className,
}: {
  image: string;
  label: string;
  hint?: string;
  active?: boolean;
  size?: number;
  onClick?: () => void;
  className?: string;
}) {
  const inner = size - 8;

  return (
    <button
      type="button"
      onClick={onClick}
      className={cn(
        "group flex w-[92px] shrink-0 flex-col items-center gap-2 text-center transition-transform duration-200 hover:-translate-y-0.5",
        className,
      )}
      aria-label={`مشاهده استوری ${label}`}
    >
      <span
        className={cn(
          "flex items-center justify-center rounded-full p-[3px]",
          active ? "story-ring" : "bg-line",
        )}
        style={{ width: size, height: size }}
      >
        <span
          className="relative overflow-hidden rounded-full border-2 border-white bg-cream"
          style={{ width: inner, height: inner }}
        >
          <Image
            src={image}
            alt={label}
            fill
            sizes="80px"
            className="object-cover transition-transform duration-300 group-hover:scale-105"
          />
        </span>
      </span>
      <span className="line-clamp-1 w-full text-[11px] font-medium text-ink">{label}</span>
      {hint ? <span className="text-[10px] text-muted">{hint}</span> : null}
    </button>
  );
}
