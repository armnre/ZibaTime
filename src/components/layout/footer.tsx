import Link from "next/link";
import { Heart } from "lucide-react";

import { LotusMark } from "@/components/brand/logo";
import {
  InstagramIcon,
  LinkedinIcon,
  TelegramIcon,
  TwitterIcon,
} from "@/components/brand/social-icons";
import { NewsletterForm } from "@/components/layout/newsletter-form";
import { toFa } from "@/lib/utils";

const QUICK_LINKS = [
  { label: "صفحه اصلی", href: "/" },
  { label: "خدمات", href: "/#categories" },
  { label: "سالن‌ها", href: "/#popular-salons" },
  { label: "استوری‌ها", href: "/#stories" },
  { label: "جست‌وجوی سالن", href: "/search" },
];

const POLICY_LINKS = [
  { label: "قوانین استفاده", href: "/#why-us" },
  { label: "حریم خصوصی", href: "/#why-us" },
  { label: "سیاست بازگشت وجه", href: "/#why-us" },
  { label: "تماس با ما", href: "/#why-us" },
];

const SOCIALS = [
  { label: "اینستاگرام", href: "https://instagram.com", icon: InstagramIcon },
  { label: "تلگرام", href: "https://telegram.org", icon: TelegramIcon },
  { label: "توییتر", href: "https://twitter.com", icon: TwitterIcon },
  { label: "لینکدین", href: "https://linkedin.com", icon: LinkedinIcon },
];

export function Footer() {
  return (
    <footer className="bg-[#2b1d25] text-white">
      <div className="container-bt grid gap-10 py-12 md:grid-cols-2 lg:grid-cols-4">
        <div className="order-1 lg:order-1">
          <h3 className="mb-3 text-sm font-bold">عضویت در خبرنامه</h3>
          <p className="mb-4 text-xs leading-6 text-white/70">
            برای دریافت جدیدترین تخفیف‌ها و اخبار زیبایی، ایمیل خود را وارد کنید.
          </p>
          <NewsletterForm />
        </div>

        <div className="order-2">
          <h3 className="mb-3 text-sm font-bold">قوانین و مقررات</h3>
          <ul className="space-y-2.5 text-[13px] text-white/70">
            {POLICY_LINKS.map((link) => (
              <li key={link.label}>
                <Link href={link.href} className="transition-colors hover:text-secondary">
                  {link.label}
                </Link>
              </li>
            ))}
          </ul>
        </div>

        <div className="order-3">
          <h3 className="mb-3 text-sm font-bold">دسترسی سریع</h3>
          <ul className="space-y-2.5 text-[13px] text-white/70">
            {QUICK_LINKS.map((link) => (
              <li key={link.label}>
                <Link href={link.href} className="transition-colors hover:text-secondary">
                  {link.label}
                </Link>
              </li>
            ))}
          </ul>
        </div>

        <div className="order-4 flex flex-col gap-4">
          <div className="flex items-center gap-2">
            <div className="flex flex-col">
              <span className="text-lg font-bold">زیبا تایم</span>
              <span className="text-[11px] text-white/60">زیبایی، همین حالا نوبت بگیر</span>
            </div>
            <LotusMark size={38} />
          </div>
          <div className="flex items-center gap-2">
            {SOCIALS.map((social) => (
              <a
                key={social.label}
                href={social.href}
                target="_blank"
                rel="noreferrer noopener"
                aria-label={social.label}
                className="flex size-10 items-center justify-center rounded-xl border border-white/15 text-white/80 transition-colors hover:border-secondary hover:text-secondary"
              >
                <social.icon className="size-4" aria-hidden />
              </a>
            ))}
          </div>
        </div>
      </div>

      <div className="border-t border-white/10">
        <div className="container-bt flex flex-col items-center justify-between gap-2 py-4 text-[11px] text-white/60 sm:flex-row">
          <p>© {toFa(1404)} تمامی حقوق برای زیبا تایم محفوظ است.</p>
          <p className="flex items-center gap-1">
            زیبایی، یک انتخاب است
            <Heart className="size-3 fill-secondary text-secondary" aria-hidden />
          </p>
        </div>
      </div>
    </footer>
  );
}
