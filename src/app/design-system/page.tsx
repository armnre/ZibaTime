import type { Metadata } from "next";
import { Heart, MapPin, Scissors, Search } from "lucide-react";

import { Logo, LotusMark } from "@/components/brand/logo";
import { Badge, Chip } from "@/components/ui/badge";
import { CategoryIconBubble } from "@/components/ui/category-icon";
import { RatingStars } from "@/components/ui/rating";
import { SalonCardSkeleton, Skeleton } from "@/components/ui/skeleton";
import { DesignSystemPlayground } from "@/features/design-system/playground";
import { getCategories, getSalons, getSalonServiceTags } from "@/server/queries";
import { SalonCard } from "@/features/salons/salon-card";
import { toFa } from "@/lib/utils";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "سیستم طراحی",
  description: "کتابخانه کامپوننت‌های رابط کاربری زیبا تایم بر اساس سند طراحی برند.",
  robots: { index: false, follow: false },
};

const COLORS = [
  { name: "Primary", hex: "#D63384", className: "bg-primary" },
  { name: "Secondary", hex: "#FBC8D8", className: "bg-secondary" },
  { name: "Accent", hex: "#984D6E", className: "bg-accent" },
  { name: "Text", hex: "#1F1F1F", className: "bg-ink" },
  { name: "Gray", hex: "#6B6B6B", className: "bg-muted" },
  { name: "Background", hex: "#FFF7FA", className: "bg-cream border border-line" },
];

function Section({
  title,
  description,
  children,
}: {
  title: string;
  description?: string;
  children: React.ReactNode;
}) {
  return (
    <section className="rounded-3xl border border-line bg-white p-6">
      <h2 className="text-base font-bold text-ink">{title}</h2>
      {description ? <p className="mt-1 text-[12px] text-muted">{description}</p> : null}
      <div className="mt-5">{children}</div>
    </section>
  );
}

export default async function DesignSystemPage() {
  const [categories, salons] = await Promise.all([getCategories(), getSalons({ limit: 1 })]);
  const tags = await getSalonServiceTags(salons.map((salon) => salon.id));

  return (
    <div className="bg-cream py-10">
      <div className="container-bt space-y-6">
        <header className="rounded-3xl border border-line bg-white p-6">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div className="flex items-center gap-3">
              <LotusMark size={54} />
              <div>
                <h1 className="text-xl font-bold text-ink">سیستم طراحی زیبا تایم</h1>
                <p className="mt-1 text-[12px] text-muted">
                  کتابخانه کامپوننت‌ها، رنگ‌ها و تایپوگرافی بر اساس سند طراحی برند
                </p>
              </div>
            </div>
            <Logo size={40} tagline />
          </div>
        </header>

        <Section title="پالت رنگ" description="مقادیر دقیق برند، به‌صورت CSS Variables و توکن Tailwind">
          <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-6">
            {COLORS.map((color) => (
              <div key={color.name} className="text-center">
                <div className={`h-16 w-full rounded-2xl ${color.className}`} />
                <p className="mt-2 text-[12px] font-medium text-ink">{color.name}</p>
                <p className="text-[11px] text-muted" dir="ltr">
                  {color.hex}
                </p>
              </div>
            ))}
          </div>
        </Section>

        <Section title="تایپوگرافی" description="فونت IRANSans (self-hosted) با فالبک Vazirmatn">
          <div className="space-y-3">
            <p className="text-3xl font-bold text-ink">زیبایی، همین حالا نوبت بگیر</p>
            <p className="text-xl font-medium text-ink">آ ب پ ت ث ج چ ح خ د ذ ر ز س ش ص ض</p>
            <p className="text-base text-muted">
              متن بدنه ۱۶ پیکسل — با زیبا تایم بهترین سالن‌ها را پیدا کنید.
            </p>
            <p className="text-2xl text-primary">{toFa("۱۲۳۴۵۶۷۸۹۰")}</p>
            <p className="font-script text-4xl text-primary">Beauty Time</p>
          </div>
        </Section>

        <Section title="آیکن دسته‌بندی خدمات" description="آیکن‌های واقعی دسته‌بندی‌ها از دیتابیس">
          <div className="flex flex-wrap gap-5">
            {categories.map((category) => (
              <div key={category.id} className="flex w-20 flex-col items-center gap-2 text-center">
                <CategoryIconBubble
                  icon={category.icon}
                  from={category.accentFrom}
                  to={category.accentTo}
                />
                <span className="text-[11px] text-muted">{category.name}</span>
              </div>
            ))}
          </div>
        </Section>

        <DesignSystemPlayground />

        <Section title="بج‌های وضعیت" description="وضعیت نوبت‌ها و پیام‌های سیستمی">
          <div className="flex flex-wrap items-center gap-2">
            <Badge tone="success">تأیید شده</Badge>
            <Badge tone="warning">در انتظار مراجعه</Badge>
            <Badge tone="info">در حال بررسی</Badge>
            <Badge tone="danger">لغو شده</Badge>
            <Badge tone="primary">تکمیل شده</Badge>
            <Badge tone="neutral">انجام شد</Badge>
            <Chip>ناخن</Chip>
            <Chip>پوست</Chip>
            <Chip>مو</Chip>
            <RatingStars value={4.8} count={354} />
          </div>
        </Section>

        <Section title="کارت سالن" description="کارت واقعی متصل به دیتابیس">
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {salons.map((salon) => (
              <SalonCard key={salon.id} salon={salon} tags={tags[salon.id] ?? []} />
            ))}
            <SalonCardSkeleton />
          </div>
        </Section>

        <Section title="اسکلتون و لودینگ" description="متناسب با پالت برند، بدون اسپینر جنریک">
          <div className="space-y-3">
            <Skeleton className="h-5 w-1/3" />
            <Skeleton className="h-4 w-2/3" />
            <Skeleton className="h-24 w-full" />
          </div>
        </Section>

        <Section title="آیکن‌های رابط" description="ست یکدست Lucide هم‌راستا با سند طراحی">
          <div className="flex flex-wrap gap-3">
            {[Search, Heart, MapPin, Scissors].map((Icon, index) => (
              <span
                key={index}
                className="flex size-11 items-center justify-center rounded-xl border border-line text-primary"
              >
                <Icon className="size-5" aria-hidden />
              </span>
            ))}
          </div>
        </Section>
      </div>
    </div>
  );
}
