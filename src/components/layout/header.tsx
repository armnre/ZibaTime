"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { AnimatePresence, motion } from "framer-motion";
import {
  Bell,
  BellOff,
  Briefcase,
  CalendarCheck,
  ChevronLeft,
  Heart,
  LogIn,
  LogOut,
  Menu,
  Search,
  ShieldCheck,
  User,
  X,
} from "lucide-react";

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

const iconButton =
  "relative flex size-10 items-center justify-center rounded-full text-ink transition-colors hover:bg-secondary-soft hover:text-primary active:scale-95";

export function Header() {
  const [open, setOpen] = useState(false);
  const [bellOpen, setBellOpen] = useState(false);
  const [items, setItems] = useState<NotificationRow[] | null>(null);
  const [scrolled, setScrolled] = useState(false);
  const pathname = usePathname() ?? "/";
  const router = useRouter();
  const bellRef = useRef<HTMLDivElement>(null);

  const user = useSession((state) => state.user);
  const unread = useSession((state) => state.unread);
  const setUnread = useSession((state) => state.setUnread);
  const logout = useSession((state) => state.logout);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 8);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  // lock page scroll + Escape to close while the drawer is open
  useEffect(() => {
    if (!open && !bellOpen) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setOpen(false);
        setBellOpen(false);
      }
    };
    window.addEventListener("keydown", onKey);
    if (open) document.body.style.overflow = "hidden";
    return () => {
      window.removeEventListener("keydown", onKey);
      document.body.style.overflow = "";
    };
  }, [open, bellOpen]);

  // click outside closes the notifications panel
  useEffect(() => {
    if (!bellOpen) return;
    const onDown = (event: PointerEvent) => {
      if (bellRef.current && !bellRef.current.contains(event.target as Node)) setBellOpen(false);
    };
    document.addEventListener("pointerdown", onDown);
    return () => document.removeEventListener("pointerdown", onDown);
  }, [bellOpen]);

  useEffect(() => {
    if (!bellOpen) return;
    let cancelled = false;
    void (async () => {
      try {
        const response = await fetch("/api/notifications", { cache: "no-store" });
        const json = (await response.json()) as { data?: NotificationRow[] };
        if (!cancelled) setItems(json.data ?? []);
        await fetch("/api/notifications", { method: "POST" });
        if (!cancelled) setUnread(0);
      } catch {
        if (!cancelled) setItems([]);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [bellOpen, setUnread]);

  const handleLogout = async () => {
    setOpen(false);
    await logout();
    toast({ tone: "info", title: "از حساب کاربری خارج شدید" });
    router.push("/");
    router.refresh();
  };

  const isActive = (href: string) =>
    href === "/" ? pathname === "/" : !href.startsWith("/#") && pathname.startsWith(href);

  const loginHref = `/auth/login?next=${encodeURIComponent(pathname || "/")}`;
  const panelHref = user?.role === "admin" ? "/admin" : user?.role === "business" ? "/business/dashboard" : null;

  return (
    <header
      className={cn(
        "sticky top-0 z-50 pt-[env(safe-area-inset-top)] transition-[background-color,box-shadow,border-color] duration-300",
        scrolled
          ? "border-b border-line/70 bg-white/85 shadow-[0_10px_30px_-26px_rgba(152,77,110,0.7)] backdrop-blur-xl"
          : "border-b border-transparent bg-white/95",
      )}
    >
      <div className="container-bt flex h-16 items-center justify-between gap-3">
        <Link href="/" className="flex shrink-0 items-center" aria-label="زیبا تایم، صفحه اصلی">
          <span className="sm:hidden">
            <Logo size={32} />
          </span>
          <span className="hidden sm:inline-flex">
            <Logo size={36} tagline />
          </span>
        </Link>

        <nav className="hidden items-center gap-1 lg:flex" aria-label="منوی اصلی">
          {NAV_ITEMS.map((item) => {
            const active = isActive(item.href);
            return (
              <Link
                key={item.href}
                href={item.href}
                aria-current={active ? "page" : undefined}
                className={cn(
                  "rounded-full px-3.5 py-2 text-[13.5px] transition-colors",
                  active ? "bg-secondary-soft font-medium text-primary" : "text-ink hover:bg-cream hover:text-primary",
                )}
              >
                {item.label}
              </Link>
            );
          })}
        </nav>

        <div className="flex items-center gap-1">
          <Link href="/search" className={cn(iconButton, "hidden sm:flex")} aria-label="جست‌وجوی سالن‌ها">
            <Search className="size-5" />
          </Link>
          <Link
            href={user ? "/account?tab=favorites" : `/auth/login?next=${encodeURIComponent("/account")}`}
            className={cn(iconButton, "hidden sm:flex")}
            aria-label="علاقه‌مندی‌ها"
          >
            <Heart className="size-5" />
          </Link>

          {user ? (
            <div className="relative" ref={bellRef}>
              <button
                type="button"
                onClick={() => {
                  if (!bellOpen) setItems(null);
                  setBellOpen((value) => !value);
                }}
                className={iconButton}
                aria-label={`اعلان‌ها${unread ? ` (${toFa(unread)} خوانده‌نشده)` : ""}`}
                aria-expanded={bellOpen}
              >
                <Bell className="size-5" />
                {unread > 0 ? (
                  <span className="absolute right-1 top-1 flex min-w-[18px] items-center justify-center rounded-full bg-primary px-1 text-[10px] font-bold leading-[18px] text-white ring-2 ring-white">
                    {toFa(unread > 99 ? 99 : unread)}
                  </span>
                ) : null}
              </button>
              <AnimatePresence>
                {bellOpen ? (
                  <motion.div
                    initial={{ opacity: 0, y: -6, scale: 0.98 }}
                    animate={{ opacity: 1, y: 0, scale: 1 }}
                    exit={{ opacity: 0, y: -6, scale: 0.98 }}
                    transition={{ duration: 0.16 }}
                    className="fixed inset-x-3 top-[calc(4.25rem+env(safe-area-inset-top))] z-50 overflow-hidden rounded-3xl border border-line bg-white shadow-[0_24px_60px_-30px_rgba(152,77,110,0.9)] sm:absolute sm:inset-x-auto sm:left-0 sm:top-12 sm:w-96"
                  >
                    <div className="flex items-center justify-between border-b border-line px-4 py-3">
                      <p className="text-[13px] font-bold text-ink">اعلان‌های شما</p>
                      <Link href="/account?tab=notifications" onClick={() => setBellOpen(false)} className="text-[11px] text-primary hover:underline">
                        مشاهده همه
                      </Link>
                    </div>
                    <ul className="max-h-[min(60vh,22rem)] divide-y divide-line/70 overflow-y-auto overscroll-contain">
                      {items === null ? (
                        Array.from({ length: 3 }).map((_, index) => (
                          <li key={index} className="space-y-2 px-4 py-3">
                            <div className="bt-shimmer h-3 w-2/3 rounded-full" />
                            <div className="bt-shimmer h-2.5 w-full rounded-full" />
                          </li>
                        ))
                      ) : items.length === 0 ? (
                        <li className="flex flex-col items-center gap-2 px-4 py-10 text-center text-[12px] text-muted">
                          <BellOff className="size-6 text-secondary" aria-hidden />
                          اعلان تازه‌ای ندارید
                        </li>
                      ) : (
                        items.map((item) => (
                          <li key={item.id}>
                            <Link
                              href={item.href ?? "/account"}
                              onClick={() => setBellOpen(false)}
                              className="flex gap-3 px-4 py-3 transition-colors hover:bg-cream"
                            >
                              <span
                                className={cn(
                                  "mt-1.5 size-2 shrink-0 rounded-full",
                                  item.isRead ? "bg-line" : "bg-primary",
                                )}
                              />
                              <span className="min-w-0">
                                <span className="block text-[12.5px] font-medium text-ink">{item.title}</span>
                                {item.body ? (
                                  <span className="mt-0.5 block text-[11.5px] leading-5 text-muted">{item.body}</span>
                                ) : null}
                                <span className="mt-1 block text-[10.5px] text-muted/80">
                                  {relativeTimeFa(new Date(item.createdAt))}
                                </span>
                              </span>
                            </Link>
                          </li>
                        ))
                      )}
                    </ul>
                  </motion.div>
                ) : null}
              </AnimatePresence>
            </div>
          ) : null}

          {user ? (
            <Link
              href="/account"
              className="hidden h-10 items-center gap-2 rounded-full bg-secondary-soft pe-4 ps-1.5 text-[12.5px] font-medium text-primary transition-colors hover:bg-secondary sm:inline-flex"
            >
              <span className="flex size-7 items-center justify-center rounded-full bg-white text-[12px] font-bold">
                {user.fullName?.trim().charAt(0) || <User className="size-4" aria-hidden />}
              </span>
              <span className="max-w-28 truncate">{user.fullName || "حساب من"}</span>
            </Link>
          ) : (
            <Link
              href={loginHref}
              className="inline-flex h-10 items-center gap-2 rounded-full bg-primary px-4 text-[13px] font-medium text-white shadow-[0_10px_24px_-14px_rgba(214,51,132,0.9)] transition-colors hover:bg-primary-hover active:scale-[0.98]"
            >
              <LogIn className="size-4" aria-hidden />
              <span className="sm:hidden">ورود</span>
              <span className="hidden sm:inline">ورود / ثبت‌نام</span>
            </Link>
          )}

          <button
            type="button"
            onClick={() => setOpen(true)}
            className={cn(iconButton, "lg:hidden")}
            aria-label="باز کردن منو"
            aria-expanded={open}
          >
            <Menu className="size-5" />
          </button>
        </div>
      </div>

      <AnimatePresence>
        {open ? (
          <>
            <motion.div
              key="overlay"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="fixed inset-0 z-[90] bg-[#2b1d25]/50 backdrop-blur-sm lg:hidden"
              onClick={() => setOpen(false)}
            />
            <motion.aside
              key="drawer"
              role="dialog"
              aria-modal="true"
              aria-label="منوی موبایل"
              initial={{ x: "100%" }}
              animate={{ x: 0 }}
              exit={{ x: "100%" }}
              transition={{ type: "spring", stiffness: 380, damping: 38 }}
              className="fixed inset-y-0 right-0 z-[91] flex w-[86%] max-w-sm flex-col bg-white pb-[env(safe-area-inset-bottom)] pt-[env(safe-area-inset-top)] shadow-2xl lg:hidden"
            >
              <div className="flex h-16 items-center justify-between border-b border-line px-5">
                <Logo size={32} tagline />
                <button type="button" onClick={() => setOpen(false)} className={iconButton} aria-label="بستن منو">
                  <X className="size-5" />
                </button>
              </div>

              {user ? (
                <Link href="/account" onClick={() => setOpen(false)} className="mx-4 mt-4 flex items-center gap-3 rounded-2xl bg-cream p-3">
                  <span className="flex size-11 items-center justify-center rounded-full bg-primary text-base font-bold text-white">
                    {user.fullName?.trim().charAt(0) || "ز"}
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-[13.5px] font-bold text-ink">{user.fullName || "کاربر زیبا تایم"}</span>
                    <span className="block text-[11px] text-muted">مشاهده و ویرایش حساب</span>
                  </span>
                  <ChevronLeft className="size-4 text-muted" aria-hidden />
                </Link>
              ) : (
                <Link
                  href={loginHref}
                  onClick={() => setOpen(false)}
                  className="mx-4 mt-4 flex h-12 items-center justify-center gap-2 rounded-2xl bg-primary text-[14px] font-medium text-white"
                >
                  <LogIn className="size-4" aria-hidden />
                  ورود یا ثبت‌نام با شماره موبایل
                </Link>
              )}

              <nav className="flex-1 overflow-y-auto px-3 py-3" aria-label="پیوندهای منو">
                <ul className="space-y-0.5">
                  {NAV_ITEMS.map((item) => (
                    <li key={item.href}>
                      <Link
                        href={item.href}
                        onClick={() => setOpen(false)}
                        className={cn(
                          "flex items-center justify-between rounded-xl px-3 py-3.5 text-[14px] transition-colors",
                          isActive(item.href) ? "bg-secondary-soft font-medium text-primary" : "text-ink hover:bg-cream",
                        )}
                      >
                        {item.label}
                        <ChevronLeft className="size-4 text-muted/70" aria-hidden />
                      </Link>
                    </li>
                  ))}
                </ul>

                {user ? (
                  <ul className="mt-3 space-y-0.5 border-t border-line pt-3">
                    <DrawerLink href="/account?tab=appointments" icon={CalendarCheck} label="نوبت‌های من" onNavigate={() => setOpen(false)} />
                    <DrawerLink href="/account?tab=favorites" icon={Heart} label="علاقه‌مندی‌ها" onNavigate={() => setOpen(false)} />
                    {panelHref ? (
                      <DrawerLink
                        href={panelHref}
                        icon={user.role === "admin" ? ShieldCheck : Briefcase}
                        label={user.role === "admin" ? "پنل مدیریت" : "پنل کسب‌وکار"}
                        onNavigate={() => setOpen(false)}
                      />
                    ) : null}
                  </ul>
                ) : null}
              </nav>

              {user ? (
                <div className="border-t border-line p-4">
                  <button
                    type="button"
                    onClick={() => void handleLogout()}
                    className="flex h-11 w-full items-center justify-center gap-2 rounded-xl text-[13px] text-danger transition-colors hover:bg-danger-soft"
                  >
                    <LogOut className="size-4" aria-hidden />
                    خروج از حساب
                  </button>
                </div>
              ) : null}
            </motion.aside>
          </>
        ) : null}
      </AnimatePresence>
    </header>
  );
}

function DrawerLink({ href, icon: Icon, label, onNavigate }: { href: string; icon: typeof Heart; label: string; onNavigate: () => void }) {
  return (
    <li>
      <Link href={href} onClick={onNavigate} className="flex items-center gap-3 rounded-xl px-3 py-3 text-[13.5px] text-ink transition-colors hover:bg-cream">
        <span className="flex size-8 items-center justify-center rounded-lg bg-secondary-soft text-primary">
          <Icon className="size-4" aria-hidden />
        </span>
        {label}
      </Link>
    </li>
  );
}
