"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { BarChart3, Building2, CreditCard, LifeBuoy, ScrollText, ShieldCheck, Store, TicketPercent, Users } from "lucide-react";

import { cn } from "@/lib/utils";

const ITEMS = [
  { href: "/admin", label: "داشبورد و آمار", icon: BarChart3 },
  { href: "/admin/salons", label: "کسب‌وکارها", icon: Building2 },
  { href: "/admin/users", label: "کاربران", icon: Users },
  { href: "/admin/transactions", label: "تراکنش و تسویه", icon: CreditCard },
  { href: "/admin/content", label: "محتوا و کوپن", icon: TicketPercent },
  { href: "/admin/tickets", label: "پشتیبانی و شکایات", icon: LifeBuoy },
  { href: "/admin/audit", label: "Audit Log", icon: ScrollText },
];

export function AdminNav({ adminName }: { adminName: string }) {
  const pathname = usePathname();
  return (
    <aside className="lg:sticky lg:top-20">
      <div className="rounded-3xl border border-line bg-white p-4">
        <div className="flex items-center gap-2 border-b border-line pb-3">
          <span className="flex size-9 items-center justify-center rounded-xl bg-primary text-white">
            <ShieldCheck className="size-5" aria-hidden />
          </span>
          <div>
            <p className="text-[13px] font-bold text-ink">پنل مدیریت</p>
            <p className="text-[11px] text-muted">{adminName}</p>
          </div>
        </div>

        <nav className="mt-3 flex gap-1 overflow-x-auto no-scrollbar lg:flex-col" aria-label="منوی مدیریت">
          {ITEMS.map((item) => {
            const active = item.href === "/admin" ? pathname === "/admin" : pathname.startsWith(item.href);
            return (
              <Link
                key={item.href}
                href={item.href}
                aria-current={active ? "page" : undefined}
                className={cn(
                  "flex shrink-0 items-center gap-2 rounded-xl px-3 py-2.5 text-[13px] transition-colors",
                  active ? "bg-primary text-white" : "text-ink hover:bg-secondary-soft hover:text-primary",
                )}
              >
                <item.icon className="size-4" aria-hidden />
                {item.label}
              </Link>
            );
          })}
          <Link href="/" className="flex shrink-0 items-center gap-2 rounded-xl px-3 py-2.5 text-[13px] text-muted hover:text-primary">
            <Store className="size-4" aria-hidden />
            سایت عمومی
          </Link>
        </nav>
      </div>
    </aside>
  );
}
