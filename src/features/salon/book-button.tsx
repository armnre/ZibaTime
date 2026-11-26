"use client";

import { CalendarPlus } from "lucide-react";

import { useBookingStore } from "@/features/booking/booking-store";
import { cn } from "@/lib/utils";

export function BookButton({
  serviceId,
  label = "رزرو نوبت",
  size = "md",
  className,
}: {
  serviceId?: number | null;
  label?: string;
  size?: "sm" | "md";
  className?: string;
}) {
  const openBooking = useBookingStore((state) => state.openBooking);

  return (
    <button
      type="button"
      onClick={() => openBooking(serviceId ?? null)}
      className={cn(
        "inline-flex items-center justify-center gap-2 rounded-full bg-primary font-medium text-white transition-colors hover:bg-primary-hover",
        size === "sm" ? "h-9 px-4 text-[12px]" : "h-11 px-6 text-[13px]",
        className,
      )}
    >
      <CalendarPlus className={size === "sm" ? "size-3.5" : "size-4"} aria-hidden />
      {label}
    </button>
  );
}
