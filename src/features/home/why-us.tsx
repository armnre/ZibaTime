import { BadgeDollarSign, Headphones, ReceiptText, ShieldCheck, Sparkles } from "lucide-react";

import { toFa } from "@/lib/utils";

export function WhyUs({
  stats,
}: {
  stats: { salonCount: number; serviceCount: number; staffCount: number; reviewCount: number };
}) {
  const items = [
    {
      icon: Sparkles,
      title: "تنوع بالای خدمات",
      description: `${toFa(stats.serviceCount)} خدمت فعال در ${toFa(stats.salonCount)} سالن`,
    },
    {
      icon: BadgeDollarSign,
      title: "قیمت مقرون به صرفه",
      description: "مقایسه قیمت خدمات پیش از رزرو",
    },
    {
      icon: ShieldCheck,
      title: "امنیت پرداخت",
      description: "پرداخت امن و بیعانه قابل بازگشت",
    },
    {
      icon: ReceiptText,
      title: "قیمت‌های شفاف",
      description: "بدون هزینه پنهان، همان مبلغ اعلام‌شده",
    },
    {
      icon: Headphones,
      title: "پشتیبانی ۲۴ ساعته",
      description: `${toFa(stats.staffCount)} متخصص و تیم پشتیبانی کنار شما`,
    },
  ];

  return (
    <section id="why-us" className="scroll-mt-20 bg-white py-12" aria-labelledby="why-heading">
      <div className="container-bt">
        <h2 id="why-heading" className="mb-6 text-lg font-bold text-ink sm:text-xl">
          چرا زیبا تایم؟
        </h2>
        <ul className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-5">
          {items.map((item) => (
            <li
              key={item.title}
              className="flex flex-col items-center gap-2 rounded-2xl border border-line/70 bg-cream/60 p-5 text-center transition-colors hover:border-secondary"
            >
              <span className="flex size-12 items-center justify-center rounded-full bg-secondary-soft text-primary">
                <item.icon className="size-5" aria-hidden />
              </span>
              <p className="text-[13px] font-medium text-ink">{item.title}</p>
              <p className="text-[11px] leading-5 text-muted">{item.description}</p>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
