"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { Bell, CalendarCheck, Heart, LogIn, LogOut, Menu, Search, User, X } from "lucide-react";

import { Logo } from "@/components/brand/logo";
import { toast } from "@/components/ui/toast";
import { useSession } from "@/features/auth/session-store";
import { cn, relativeTimeFa, toFa } from "@/lib/utils";

const NAV_ITEMS = [
  { label: "صفحه اصلی", href: "/" },
  { label: "سالن‌ها", href: "/search" },
  { label: "خدمات", href: "/#categories" },
  { label: "مناطق", href: "/#districts" },
  { label: "استوری‌ها", href: "/#stories" },
  { label: "درباره ما", href: "/#why-us" },
];

type NotificationRow = {
  id: number;
  title: string;
  body: string | null;
  href: string | null;
  isRead: boolean;
  createdAt: string;
};

export function Header() {
  const [open, setOpen] = useState(false);
  const [bellOpen, setBellOpen] = useState(false);
  const [items, setItems] = useState<NotificationRow[]>([]);
  const pathname = usePathname();
  const router = useRouter();
  const panelRef = useRef<HTMLDivElement>(null);

  const user = useSession((state) => state.user);
  const unread = useSession((state) => state.unread);
  const setUnread = useSession((state) => state.setUnread);
  const logout = useSession((state) => state.logout);

  useEffect(() => {
    if (!bellOpen) return;
    let cancelled = false;
    void (async () => {
      const response = await fetch("/api/notifications", { cache: "no-store" });
      const json = (await response.json()) as { data?: NotificationRow[] };
      if (!cancelled) setItems(json.data ?? []);
      await fetch("/api/notifications", { method: "POST" });
      if (!cancelled) setUnread(0);
    })();
    return () => {
      cancelled = true;
    };
  }, [bellOpen, setUnread]);

  const closeMenus = () => {
    setOpen(false);
    setBellOpen(false);
  };

  const goFavorites = () => {
    if (!user) {
      router.push(`/auth/login?next=${encodeURIComponent("/account")}`);
      return;
    }
    router.push("/account");
  };

  return (
    <header className="sticky top-0 z-50 border-b border-line/70 bg-white/95 backdrop-blur">
      <div className="container-bt flex h-16 items-center justify-between gap-4">
        <Link href="/" className="flex items-center gap-2" aria-label="زیبا تایم، صفحه اصلی">
          <Logo size={34} tagline />
        </Link>

        <nav className="hidden items-center gap-6 lg:flex" aria-label="منوی اصلی">
          {NAV_ITEMS.map((item) => {
            const isActive =
              item.href === "/" ? pathname === "/" : pathname.startsWith(item.href.split("#")[0]) && item.href !== "/";
            return (
              <Link
                key={item.href}
                href={item.href}
                onClick={closeMenus}
                className={cn(
                  "relative py-1 text-sm transition-colors hover:text-primary",
                  isActive ? "font-medium text-primary" : "text-ink",
                )}
              >
                {item.label}
                {isActive ? (
                  <span className="absolute -bottom-1 right-0 h-0.5 w-full rounded-full bg-primary" />
                ) : null}
              </Link>
            );
          })}
        </nav>

        <div className="flex items-center gap-1.5">
          {user ? (
            <div className="relative" ref={panelRef}>
              <button
                type="button"
                onClick={() => setBellOpen((value) => !value)}
                className="relative flex size-9 items-center justify-center rounded-full text-ink transition-colors hover:bg-secondary-soft hover:text-primary"
                aria-label={`اعلان‌ها${unread ? ` (${unread} خوانده‌نشده)` : ""}`}
                aria-expanded={bellOpen}
              >
                <Bell className="size-5" />
                {unread > 0 ? (
                  <span className="absolute -right-0.5 -top-0.5 flex min-w-4 items-center justify-center rounded-full bg-primary px-1 text-[9px] font-medium text-white">
                    {toFa(unread)}
                  </span>
                ) : null}
              </button>

              {bellOpen ? (
                <div className="absolute left-0 top-11 z-50 w-80 overflow-hidden rounded-2xl border border-line bg-white shadow-[0_20px_50px_-30px_rgba(152,77,110,0.9)]">
                  <p className="border-b border-line px-4 py-3 text-[13px] font-medium text-ink">
                    اعلان‌های شما
                  </p>
                  <ul className="max-h-80 divide-y divide-line/70 overflow-y-auto">
                    {items.length === 0 ? (
                      <li className="px-4 py-6 text-center text-[12px] text-muted">
                        اعلانی وجود ندارد
                      </li>
                    ) : (
                      items.map((item) => (
                        <li key={item.id}>
                          <Link
                            href={item.href ?? "#"}
                            onClick={closeMenus}
                            className="block px-4 py-3 transition-colors hover:bg-cream"
                          >
                            <p className="text-[12px] font-medium text-ink">{item.title}</p>
                            {item.body ? (
                              <p className="mt-1 text-[11px] leading-5 text-muted">{item.body}</p>
                            ) : null}
                            <p className="mt-1 text-[10px] text-muted/80">
                              {relativeTimeFa(new Date(item.createdAt))}
                            </p>
                          </Link>
                        </li>
                      ))
                    )}
                  </ul>
                </div>
              ) : null}
            </div>
          ) : null}

          <button
            type="button"
            onClick={goFavorites}
            className="hidden size-9 items-center justify-center rounded-full text-ink transition-colors hover:bg-secondary-soft hover:text-primary sm:flex"
            aria-label="علاقه‌مندی‌ها"
          >
            <Heart className="size-5" />
          </button>
          <Link
            href="/search"
            className="hidden size-9 items-center justify-center rounded-full text-ink transition-colors hover:bg-secondary-soft hover:text-primary sm:flex"
            aria-label="جست‌وجوی سالن‌ها"
          >
            <Search className="size-5" />
          </Link>

          {user ? (
            <div className="flex items-center gap-1.5">
              <Link
                href="/account"
                className="inline-flex h-10 items-center gap-2 rounded-full bg-secondary-soft px-3 text-[12px] font-medium text-primary transition-colors hover:bg-secondary"
              >
                <User className="size-4" aria-hidden />
                <span className="hidden max-w-24 truncate sm:inline">{user.fullName}</span>
              </Link>
              <button
                type="button"
                onClick={async () => {
                  await logout();
                  toast({ tone: "info", title: "از حساب کاربری خارج شدید" });
                  router.push("/");
                  router.refresh();
                }}
                className="flex size-9 items-center justify-center rounded-full text-muted transition-colors hover:bg-danger-soft hover:text-danger"
                aria-label="خروج از حساب"
              >
                <LogOut className="size-4" />
              </button>
            </div>
          ) : (
            <Link
              href={`/auth/login?next=${encodeURIComponent(pathname || "/")}`}
              className="inline-flex h-10 items-center gap-2 rounded-full bg-accent px-4 text-[13px] font-medium text-white transition-colors hover:bg-primary"
            >
              <LogIn className="size-4" aria-hidden />
              ورود / ثبت‌نام
            </Link>
          )}

          <button
            type="button"
            onClick={() => setOpen((value) => !value)}
            className="flex size-10 items-center justify-center rounded-full text-ink transition-colors hover:bg-secondary-soft lg:hidden"
            aria-label={open ? "بستن منو" : "باز کردن منو"}
            aria-expanded={open}
          >
            {open ? <X className="size-5" /> : <Menu className="size-5" />}
          </button>
        </div>
      </div>

      {open ? (
        <nav className="border-t border-line bg-white lg:hidden" aria-label="منوی موبایل">
          <ul className="container-bt flex flex-col py-2">
            {NAV_ITEMS.map((item) => (
              <li key={item.href}>
                <Link
                  href={item.href}
                  onClick={closeMenus}
                  className="block rounded-xl px-2 py-3 text-sm text-ink transition-colors hover:bg-secondary-soft hover:text-primary"
                >
                  {item.label}
                </Link>
              </li>
            ))}
            {user ? (
              <li>
                <Link
                  href="/account"
                  onClick={closeMenus}
                  className="flex items-center gap-2 rounded-xl px-2 py-3 text-sm text-ink hover:bg-secondary-soft hover:text-primary"
                >
                  <CalendarCheck className="size-4" aria-hidden />
                  نوبت‌های من
                </Link>
              </li>
            ) : null}
          </ul>
        </nav>
      ) : null}
    </header>
  );
}
