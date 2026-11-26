"use client";

import { create } from "zustand";

export type SessionUser = {
  id: number;
  fullName: string;
  phone: string;
  email: string | null;
  role: "customer" | "business" | "admin";
  avatarUrl?: string | null;
};

type SessionState = {
  user: SessionUser | null;
  unread: number;
  favorites: number[];
  loaded: boolean;
  load: () => Promise<void>;
  setUser: (user: SessionUser | null) => void;
  setUnread: (count: number) => void;
  toggleFavoriteLocal: (salonId: number, favorited: boolean) => void;
  logout: () => Promise<void>;
};

export const useSession = create<SessionState>((set, get) => ({
  user: null,
  unread: 0,
  favorites: [],
  loaded: false,
  async load() {
    try {
      const response = await fetch("/api/auth/me", { cache: "no-store" });
      const json = (await response.json()) as {
        user: SessionUser | null;
        unreadNotifications?: number;
      };
      set({ user: json.user, unread: json.unreadNotifications ?? 0, loaded: true });

      if (json.user) {
        const favResponse = await fetch("/api/favorites", { cache: "no-store" });
        const favJson = (await favResponse.json()) as { salonIds?: number[] };
        set({ favorites: favJson.salonIds ?? [] });
      } else {
        set({ favorites: [] });
      }
    } catch {
      set({ loaded: true });
    }
  },
  setUser(user) {
    set({ user });
  },
  setUnread(count) {
    set({ unread: count });
  },
  toggleFavoriteLocal(salonId, favorited) {
    const current = get().favorites;
    set({
      favorites: favorited
        ? Array.from(new Set([...current, salonId]))
        : current.filter((id) => id !== salonId),
    });
  },
  async logout() {
    await fetch("/api/auth/logout", { method: "POST" });
    set({ user: null, favorites: [], unread: 0 });
  },
}));
