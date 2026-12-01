"use client";

import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  CalendarDays,
  ExternalLink,
  LayoutDashboard,
  QrCode,
  Radio,
  Scissors,
  TicketPercent,
  Users,
  UsersRound,
  Wallet,
} from "lucide-react";

import { cn } from "@/lib/utils";

const ITEMS = [
  { href: "/business/dashboard", label: "داشبورد و تقویم", icon: LayoutDashboard },
  { href: "/business/checkin", label: "پذیرش (QR)", icon: QrCode },
  { href: "/business/services", label: "خدمات", icon: Scissors },
  { href: "/business/staff", label: "متخصص‌ها", icon: UsersRound },
  { href: "/business/stories", label: "استوری", icon: Radio },
  { href: "/business/coupons", label: "کوپن تخفیف", icon: TicketPercent },
  { href: "/business/customers", label: "مشتری‌ها", icon: Users },
  { href: "/business/wallet", label: "کیف پول و تسویه", icon: Wallet },
];

export function BusinessNav({
  salon,
  salons,
  userName,
}: {
  salon: { id: number; name: string; slug: string; coverImage: string };
  salons: { id: number; name: string }[];
  userName: string;
}) {
  const pathname = usePathname();
  return (
    <aside className="lg:col-span-3">
      <div className="rounded-3xl border border-line bg-white p-4 lg:sticky lg:top-20">
        <div className="flex items-center gap-3">
          <span className="relative size-12 shrink-0 overflow-hidden rounded-xl">
            <Image src={salon.coverImage} alt={salon.name} fill sizes="48px" className="object-cover" />
          </span>
          <div className="min-w-0">
            <p className="truncate text-[13px] font-bold text-ink">{salon.name}</p>
            <p className="text-[11px] text-muted">مدیر: {userName}</p>
          </div>
        </div>

        {salons.length > 1 ? (
          <div className="mt-3 flex flex-wrap gap-1">
            {salons.map((item) => (
              <span key={item.id} className={cn("rounded-full px-2 py-0.5 text-[10px]", item.id === salon.id ? "bg-primary text-white" : "bg-cream text-muted")}>
                {item.name}
              </span>
            ))}
          </div>
        ) : null}

        <Link href={`/${salon.slug}`} className="mt-3 flex items-center gap-1 text-[11px] text-primary hover:underline">
          <ExternalLink className="size-3" aria-hidden />
          مشاهده صفحه عمومی
        </Link>

        <nav className="mt-4 flex gap-1 overflow-x-auto no-scrollbar lg:flex-col" aria-label="منوی کسب‌وکار">
          {ITEMS.map((item) => {
            const active = pathname.startsWith(item.href);
            return (
              <Link
                key={item.href}
                href={item.href}
                aria-current={active ? "page" : undefined}
                className={cn(
                  "flex shrink-0 items-center gap-2 rounded-full px-3.5 py-2 text-[12.5px] transition-colors lg:rounded-xl lg:px-3 lg:py-2.5 lg:text-[13px]",
                  active ? "bg-primary text-white" : "text-ink hover:bg-secondary-soft hover:text-primary",
                )}
              >
                <item.icon className="size-4" aria-hidden />
                {item.label}
              </Link>
            );
          })}
          <Link href="/account" className="flex shrink-0 items-center gap-2 rounded-xl px-3 py-2.5 text-[13px] text-muted hover:text-primary">
            <CalendarDays className="size-4" aria-hidden />
            حساب شخصی
          </Link>
        </nav>
      </div>
    </aside>
  );
}
