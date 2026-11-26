"use client";

import { useState } from "react";
import { Heart, MapPin, Search } from "lucide-react";

import { Button } from "@/components/ui/button";
import { JalaliCalendar, TimePicker } from "@/components/ui/calendar";
import { SearchInput, SelectBox, Toggle } from "@/components/ui/inputs";
import { StoryRing } from "@/components/ui/story-ring";
import { toast } from "@/components/ui/toast";
import { formatJalali } from "@/lib/utils";

const TIME_SLOTS = ["09:00", "10:30", "12:00", "14:30", "16:00", "17:30", "19:00", "20:30"];

function Block({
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

export function DesignSystemPlayground() {
  const [loading, setLoading] = useState(false);
  const [notify, setNotify] = useState(true);
  const [date, setDate] = useState<Date | null>(null);
  const [slot, setSlot] = useState<string | null>(null);

  return (
    <div className="space-y-6">
      <Block title="دکمه‌ها" description="حالت‌های hover / active / disabled / loading">
        <div className="flex flex-wrap items-center gap-3">
          <Button
            onClick={() => {
              setLoading(true);
              window.setTimeout(() => setLoading(false), 1200);
            }}
            loading={loading}
          >
            دکمه اصلی
          </Button>
          <Button variant="secondary">دکمه ثانویه</Button>
          <Button variant="outline">دکمه خطی</Button>
          <Button variant="ghost">دکمه شفاف</Button>
          <Button variant="soft" icon={<Heart className="size-4" aria-hidden />}>
            علاقه‌مندی
          </Button>
          <Button disabled>غیرفعال</Button>
          <Button size="sm">کوچک</Button>
          <Button size="lg">بزرگ</Button>
        </div>
      </Block>

      <Block title="فیلدهای ورودی" description="اینپوت جست‌وجو، سلکت باکس و تاگل">
        <div className="grid gap-4 md:grid-cols-3">
          <SearchInput placeholder="جستجو کنید..." aria-label="جستجو" />
          <SearchInput
            placeholder="چه خدمتی می‌خوای؟"
            icon={<Search className="size-4" aria-hidden />}
            aria-label="خدمت"
          />
          <SelectBox
            label="شهر و منطقه"
            icon={<MapPin className="size-4" aria-hidden />}
            options={[
              { value: "tehran", label: "تهران" },
              { value: "karaj", label: "کرج" },
              { value: "isfahan", label: "اصفهان" },
            ]}
          />
        </div>
        <div className="mt-4 flex flex-wrap items-center gap-6">
          <Toggle checked={notify} onChange={setNotify} label="تخفیف ویژه" />
          <Toggle label="یادآوری نوبت" />
        </div>
      </Block>

      <Block title="Toast / اعلان" description="اعلان‌های موفقیت، خطا و اطلاع‌رسانی">
        <div className="flex flex-wrap gap-3">
          <Button
            variant="secondary"
            onClick={() =>
              toast({
                tone: "success",
                title: "رزرو شما با موفقیت ثبت شد",
                description: "جزئیات رزرو به شما ارسال شد.",
              })
            }
          >
            موفقیت
          </Button>
          <Button
            variant="secondary"
            onClick={() =>
              toast({ tone: "error", title: "خطا در پرداخت", description: "لطفاً دوباره تلاش کنید." })
            }
          >
            خطا
          </Button>
          <Button
            variant="secondary"
            onClick={() => toast({ tone: "warning", title: "زمان انتخابی رزرو شده است" })}
          >
            هشدار
          </Button>
          <Button
            variant="secondary"
            onClick={() => toast({ tone: "info", title: "یادآوری: نوبت شما فردا ساعت ۱۶:۰۰" })}
          >
            اطلاع‌رسانی
          </Button>
        </div>
      </Block>

      <Block title="تقویم و انتخاب زمان" description="تقویم شمسی و تایم‌پیکر آماده جریان رزرو فاز ۲">
        <div className="grid gap-5 md:grid-cols-2">
          <JalaliCalendar value={date} onChange={setDate} />
          <div>
            <TimePicker slots={TIME_SLOTS} value={slot} onChange={setSlot} disabledSlots={["12:00"]} />
            <p className="mt-4 rounded-2xl bg-cream p-4 text-[12px] text-muted">
              انتخاب شما:{" "}
              <span className="font-medium text-primary">
                {date ? formatJalali(date) : "بدون تاریخ"} {slot ? `— ساعت ${slot}` : ""}
              </span>
            </p>
          </div>
        </div>
      </Block>

      <Block title="حلقه استوری" description="کامپوننت Story Ring برای پیش‌نمایش استوری کسب‌وکارها">
        <div className="flex flex-wrap gap-4">
          <StoryRing
            image="/images/stories/promo.jpg"
            label="استوری فعال"
            hint="۳ استوری"
            onClick={() => toast({ tone: "info", title: "این نمونه فقط برای پیش‌نمایش است" })}
          />
          <StoryRing
            image="/images/salons/mahoor.jpg"
            label="بدون استوری"
            active={false}
            onClick={() => toast({ tone: "info", title: "استوری فعالی وجود ندارد" })}
          />
        </div>
      </Block>
    </div>
  );
}
