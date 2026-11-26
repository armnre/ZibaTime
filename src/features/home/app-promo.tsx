import Image from "next/image";
import QRCode from "qrcode";
import { Heart, Search, Star } from "lucide-react";

import { LotusMark } from "@/components/brand/logo";
import { CategoryIconBubble } from "@/components/ui/category-icon";
import { PwaInstallCard } from "@/features/pwa/install";
import type { Category, Salon } from "@/db/schema";
import { toFa } from "@/lib/utils";

export async function AppPromo({
  showcaseSalon,
  categories,
  siteUrl,
}: {
  showcaseSalon?: Salon;
  categories: Category[];
  siteUrl: string;
}) {
  const qrSvg = await QRCode.toString(siteUrl, {
    type: "svg",
    margin: 0,
    color: { dark: "#1F1F1F", light: "#0000" },
  });

  return (
    <section className="py-10" aria-labelledby="app-heading">
      <div className="container-bt">
        <div className="grid items-center gap-8 overflow-hidden rounded-3xl bg-gradient-to-l from-[#fde8f0] via-[#fdf1f6] to-[#fff7fa] p-6 sm:p-10 lg:grid-cols-2">
          <div>
            <h2 id="app-heading" className="text-xl font-bold text-ink sm:text-2xl">
              زیبا تایم را روی گوشی خودت نصب کن
            </h2>
            <p className="mt-3 max-w-lg text-[13px] leading-7 text-muted">
              زیبا تایم یک وب‌اپ (PWA) است؛ نیازی به دانلود از فروشگاه نیست. با یک لمس نصبش کن و
              سریع‌تر از همیشه نوبت بگیر — حتی با اینترنت ضعیف.
            </p>

            <div className="mt-6 space-y-4">
              <PwaInstallCard />
              <div className="flex items-center gap-3">
                <div
                  className="size-20 shrink-0 rounded-xl bg-white p-2 shadow-sm [&>svg]:size-full"
                  dangerouslySetInnerHTML={{ __html: qrSvg }}
                  aria-hidden
                />
                <p className="text-[11px] leading-6 text-muted">
                  با موبایل QR را اسکن کنید و مستقیم وارد وب‌اپ شوید؛
                  <br />
                  بدون نیاز به فروشگاه اپلیکیشن.
                </p>
              </div>
            </div>
          </div>

          <div className="flex items-end justify-center gap-4">
            {/* splash screen mockup */}
            <div className="relative h-[320px] w-[160px] rounded-[26px] border-[6px] border-ink bg-gradient-to-b from-[#fde4ec] to-white p-3 shadow-[0_25px_50px_-30px_rgba(31,31,31,0.8)] sm:h-[360px] sm:w-[180px]">
              <div className="absolute left-1/2 top-1 h-1.5 w-10 -translate-x-1/2 rounded-full bg-ink/70" />
              <div className="flex h-full flex-col items-center justify-center gap-3 text-center">
                <LotusMark size={54} />
                <p className="text-base font-bold text-primary">زیبا تایم</p>
                <p className="text-[10px] text-muted">زیبایی، همین حالا نوبت بگیر</p>
                <span className="mt-3 rounded-full bg-primary px-5 py-2 text-[11px] text-white">
                  شروع کنید
                </span>
              </div>
            </div>

            {/* home screen mockup */}
            <div className="relative hidden h-[360px] w-[180px] rounded-[26px] border-[6px] border-ink bg-white p-2.5 shadow-[0_25px_50px_-30px_rgba(31,31,31,0.8)] sm:block sm:h-[400px] sm:w-[200px]">
              <div className="absolute left-1/2 top-1 h-1.5 w-10 -translate-x-1/2 rounded-full bg-ink/70" />
              <div className="mt-3 flex h-full flex-col gap-2.5">
                <div className="flex items-center justify-between">
                  <span className="text-[9px] font-medium text-ink">سلام، سارا 👋</span>
                  <Heart className="size-3 text-primary" aria-hidden />
                </div>
                <div className="flex h-7 items-center gap-1 rounded-full bg-cream px-2">
                  <Search className="size-3 text-primary" aria-hidden />
                  <span className="text-[8px] text-muted">دنبال چه خدمتی هستی؟</span>
                </div>
                <div className="grid grid-cols-4 gap-1.5">
                  {categories.slice(0, 4).map((category) => (
                    <div key={category.id} className="flex flex-col items-center gap-1">
                      <CategoryIconBubble
                        icon={category.icon}
                        from={category.accentFrom}
                        to={category.accentTo}
                        size="sm"
                      />
                      <span className="line-clamp-1 text-[7px] text-muted">{category.name}</span>
                    </div>
                  ))}
                </div>
                {showcaseSalon ? (
                  <div className="overflow-hidden rounded-xl border border-line">
                    <div className="relative h-16 w-full">
                      <Image
                        src={showcaseSalon.coverImage}
                        alt={showcaseSalon.name}
                        fill
                        sizes="200px"
                        className="object-cover"
                      />
                    </div>
                    <div className="space-y-1 p-1.5">
                      <p className="text-[8px] font-medium text-ink">{showcaseSalon.name}</p>
                      <p className="flex items-center gap-0.5 text-[7px] text-muted">
                        <Star className="size-2 fill-[#F5B301] text-[#F5B301]" aria-hidden />
                        {toFa(showcaseSalon.rating.toFixed(1))} ({toFa(showcaseSalon.reviewCount)})
                      </p>
                      <span className="block rounded-full bg-primary py-1 text-center text-[7px] text-white">
                        مشاهده خدمات
                      </span>
                    </div>
                  </div>
                ) : null}
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}


