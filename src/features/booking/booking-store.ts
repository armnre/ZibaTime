"use client";

import { create } from "zustand";

type BookingState = {
  open: boolean;
  serviceId: number | null;
  openBooking: (serviceId?: number | null) => void;
  closeBooking: () => void;
};

export const useBookingStore = create<BookingState>((set) => ({
  open: false,
  serviceId: null,
  openBooking: (serviceId = null) => set({ open: true, serviceId }),
  closeBooking: () => set({ open: false, serviceId: null }),
}));
