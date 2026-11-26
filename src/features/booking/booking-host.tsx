"use client";

import { useEffect } from "react";
import { useSearchParams } from "next/navigation";

import {
  BookingDialog,
  type BookingService,
  type BookingStaff,
} from "@/features/booking/booking-dialog";
import { useBookingStore } from "@/features/booking/booking-store";

/** Mounted once per salon page; owns the booking wizard instance. */
export function BookingHost(props: {
  salonId: number;
  salonSlug: string;
  salonName: string;
  depositPercent: number;
  services: BookingService[];
  staff: BookingStaff[];
}) {
  const open = useBookingStore((state) => state.open);
  const serviceId = useBookingStore((state) => state.serviceId);
  const openBooking = useBookingStore((state) => state.openBooking);
  const closeBooking = useBookingStore((state) => state.closeBooking);
  const params = useSearchParams();

  // reopen automatically after the login redirect (?book=1)
  useEffect(() => {
    if (params.get("book") === "1") openBooking(null);
  }, [openBooking, params]);

  return (
    <BookingDialog
      open={open}
      onClose={closeBooking}
      salonId={props.salonId}
      salonSlug={props.salonSlug}
      salonName={props.salonName}
      depositPercent={props.depositPercent}
      services={props.services}
      staff={props.staff}
      initialServiceId={serviceId}
    />
  );
}
