"use client";

import Link from "next/link";
import { usePathname, useSearchParams } from "next/navigation";
import { CalendarCheck, Home, Search, Sparkles, User } from "lucide-react";
import { motion } from "framer-motion";

import { useSession } from "@/features/auth/session-store";
import { cn } from "@/lib/utils";

const HIDDEN_PREFIXES = ["/admin", "/auth", "/design-system", "/offline"];

/** App-style bottom navigation for phones and the installed PWA. */
export function MobileTabBar() {
  const pathname = usePathname() ?? "/";
  const searchParams = useSearchParams();
  const user = useSession((state) => state.user);

  if (HIDDEN_PREFIXES.some((prefix) => pathname.startsWith(prefix))) return null;

  const accountHref = (tab?: string) => {
    const target = tab ? `/account?tab=${tab}` : "/account";
    return user ? target : `/auth/login?next=${encodeURIComponent(target)}`;
  };
  const tab = searchParams?.get("tab");

  const items = [
    { label: "خانه", href: "/", icon: Home, active: pathname === "/" },
    { label: "جست‌وجو", href: "/search", icon: Search, active: pathname.startsWith("/search") },
    { label: "استوری", href: "/#stories", icon: Sparkles, active: false },
    {
      label: "نوبت‌ها",
      href: accountHref("appointments"),
      icon: CalendarCheck,
      active: pathname.startsWith("/account") && (!tab || tab === "appointments"),
    },
    {
      label: user ? "حساب من" : "ورود",
      href: user ? (user.role === "admin" ? "/admin" : user.role === "business" ? "/business/dashboard" : "/account?tab=profile") : accountHref(),
      icon: User,
      active: (pathname.startsWith("/account") && !!tab && tab !== "appointments") || pathname.startsWith("/business"),
    },
  ];

  return (
    <nav
      aria-label="منوی پایین"
      className="fixed inset-x-0 bottom-0 z-[80] border-t border-line/80 bg-white/90 pb-[env(safe-area-inset-bottom)] shadow-[0_-12px_30px_-24px_rgba(152,77,110,0.55)] backdrop-blur-xl lg:hidden"
    >
      <ul className="mx-auto grid h-16 max-w-lg grid-cols-5">
        {items.map((item) => (
          <li key={item.label}>
            <Link
              href={item.href}
              aria-current={item.active ? "page" : undefined}
              className={cn(
                "relative flex h-full flex-col items-center justify-center gap-1 text-[10.5px] transition-colors active:scale-95",
                item.active ? "font-bold text-primary" : "text-muted",
              )}
            >
              {item.active ? (
                <motion.span
                  layoutId="bt-tab-pill"
                  className="absolute top-1.5 h-8 w-12 rounded-full bg-secondary-soft"
                  transition={{ type: "spring", stiffness: 420, damping: 34 }}
                />
              ) : null}
              <item.icon className="relative size-[22px]" strokeWidth={item.active ? 2.3 : 1.8} aria-hidden />
              <span className="relative">{item.label}</span>
            </Link>
          </li>
        ))}
      </ul>
    </nav>
  );
}
