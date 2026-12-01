import Image from "next/image";
import { Headphones, Heart, ShieldCheck, Zap } from "lucide-react";

import { HeroSearch } from "@/features/home/hero-search";

const FEATURES = [
  { icon: Zap, label: "رزرو سریع و آسان" },
  { icon: ShieldCheck, label: "پرداخت امن" },
  { icon: Headphones, label: "پشتیبانی ۲۴ ساعته" },
];

export function Hero({
  cities,
  serviceSuggestions,
  defaultQuery,
  defaultCity,
}: {
  cities: { city: string; count: number }[];
  serviceSuggestions: string[];
  defaultQuery?: string;
  defaultCity?: string;
}) {
  return (
    <section className="relative isolate overflow-hidden bg-cream" aria-label="جست‌وجوی سالن زیبایی">
      <div className="absolute inset-0 -z-10">
        <Image
          src="/images/hero.jpg"
          alt="متخصص زیبایی با پوشش محجبه در سالن زیبایی"
          fill
          priority
          sizes="100vw"
          className="object-cover object-[70%_center] lg:object-[40%_center]"
        />
        <div className="absolute inset-0 bg-gradient-to-b from-transparent via-[#fff7fa]/85 to-[#fff7fa] sm:bg-gradient-to-l sm:from-white/10 sm:via-[#fdf0f5]/80 sm:to-[#fff7fa]/95 lg:from-transparent lg:via-[#fdf0f5]/70 lg:to-[#fff7fa]/95" />
      </div>

      <div className="container-bt">
        <div className="grid items-center gap-6 pb-10 pt-40 sm:min-h-[540px] sm:py-14 lg:min-h-[600px] lg:grid-cols-12">
          <div className="lg:col-span-6 lg:col-start-7">
            <h1 className="text-balance-fa text-[28px] leading-[1.5] font-extrabold text-ink sm:text-4xl lg:text-[42px] lg:leading-[1.45]">
              زیبایی،
              <br />
              همین حالا نوبت بگیر
            </h1>
            <p className="mt-4 max-w-xl text-sm leading-7 text-muted sm:text-[15px]">
              با زیبا تایم، بهترین سالن‌ها و متخصصان زیبایی را در شهر خود پیدا کنید و به راحتی نوبت
              رزرو کنید.
            </p>

            <div className="mt-7">
              <HeroSearch
                cities={cities}
                serviceSuggestions={serviceSuggestions}
                defaultQuery={defaultQuery}
                defaultCity={defaultCity}
              />
            </div>

            <ul className="mt-6 grid grid-cols-3 gap-2 text-[11.5px] text-ink sm:mt-7 sm:flex sm:flex-wrap sm:items-center sm:gap-x-6 sm:gap-y-3 sm:text-[13px]">
              {FEATURES.map((feature, index) => (
                <li key={feature.label} className="flex items-center justify-center gap-4 rounded-2xl bg-white/80 px-2 py-2.5 backdrop-blur sm:justify-start sm:bg-transparent sm:p-0">
                  <span className="flex flex-col items-center gap-1.5 text-center sm:flex-row sm:gap-2">
                    <feature.icon className="size-4 text-primary" aria-hidden />
                    {feature.label}
                  </span>
                  {index < FEATURES.length - 1 ? (
                    <span className="hidden h-4 w-px bg-line sm:block" />
                  ) : null}
                </li>
              ))}
            </ul>
          </div>

          <div className="pointer-events-none hidden lg:col-span-5 lg:col-start-1 lg:block">
            <div className="relative flex h-40 items-center justify-center">
              <Heart className="absolute -top-2 right-10 size-5 fill-white/70 text-white/70" aria-hidden />
              <p className="font-script text-5xl leading-tight text-white drop-shadow-[0_2px_10px_rgba(152,77,110,0.55)]">
                Beauty
                <br />
                <span className="pr-8">Time</span>
              </p>
              <Heart className="absolute bottom-2 left-16 size-4 fill-white/70 text-white/70" aria-hidden />
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
