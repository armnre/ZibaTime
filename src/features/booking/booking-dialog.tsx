"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import Image from "next/image";
import { usePathname, useRouter } from "next/navigation";
import { AnimatePresence, motion } from "framer-motion";
import {
  CalendarDays,
  Check,
  ChevronLeft,
  Clock,
  CreditCard,
  Loader2,
  Sparkles,
  UserRound,
  X,
} from "lucide-react";

import { Button } from "@/components/ui/button";
import { toast } from "@/components/ui/toast";
import { useSession } from "@/features/auth/session-store";
import { cn, formatDuration, formatJalali, formatToman, toFa } from "@/lib/utils";

export type BookingService = {
  id: number;
  name: string;
  price: number;
  durationMinutes: number;
  categoryName: string | null;
};

export type BookingStaff = {
  id: number;
  name: string;
  specialty: string;
  avatarUrl: string | null;
};

type AvailabilityDay = {
  date: string;
  weekday: string;
  closed: boolean;
  slots: { start: string; end: string; label: string; availableStaffIds: number[] }[];
};

type AvailabilityPayload = {
  salonId: number;
  serviceId: number;
  serviceName: string;
  durationMinutes: number;
  price: number;
  depositPercent: number;
  depositAmount: number;
  staff: BookingStaff[];
  days: AvailabilityDay[];
};

const STEPS = ["خدمت", "متخصص", "زمان", "تأیید"] as const;

const PENDING_KEY = "bt_pending_booking";

export function BookingDialog({
  open,
  onClose,
  salonId,
  salonSlug,
  salonName,
  depositPercent,
  services,
  staff,
  initialServiceId,
}: {
  open: boolean;
  onClose: () => void;
  salonId: number;
  salonSlug: string;
  salonName: string;
  depositPercent: number;
  services: BookingService[];
  staff: BookingStaff[];
  initialServiceId?: number | null;
}) {
  const router = useRouter();
  const pathname = usePathname();
  const user = useSession((state) => state.user);

  const [step, setStep] = useState(0);
  const [serviceId, setServiceId] = useState<number | null>(initialServiceId ?? null);
  const [staffId, setStaffId] = useState<number | null>(null);
  const [dayIndex, setDayIndex] = useState(0);
  const [slotStart, setSlotStart] = useState<string | null>(null);
  const [availability, setAvailability] = useState<AvailabilityPayload | null>(null);
  const [loadingSlots, setLoadingSlots] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [note, setNote] = useState("");
  const [couponCode, setCouponCode] = useState("");
  const [coupon, setCoupon] = useState<{ code: string; discount: number; finalTotal: number; depositAmount: number; description: string } | null>(null);
  const [couponLoading, setCouponLoading] = useState(false);

  const service = useMemo(
    () => services.find((item) => item.id === serviceId) ?? null,
    [serviceId, services],
  );

  // restore a booking draft after the login round-trip
  useEffect(() => {
    if (!open) return;
    const raw = window.sessionStorage.getItem(PENDING_KEY);
    if (!raw) return;
    try {
      const draft = JSON.parse(raw) as {
        salonId: number;
        serviceId: number;
        staffId: number | null;
        slotStart: string | null;
        note?: string;
      };
      if (draft.salonId === salonId) {
        setServiceId(draft.serviceId);
        setStaffId(draft.staffId);
        setSlotStart(draft.slotStart);
        setNote(draft.note ?? "");
        setStep(3);
      }
    } catch {
      /* ignore malformed drafts */
    }
    window.sessionStorage.removeItem(PENDING_KEY);
  }, [open, salonId]);

  useEffect(() => {
    if (initialServiceId) {
      setServiceId(initialServiceId);
      setStep(1);
    }
  }, [initialServiceId]);

  const fetchAvailability = useCallback(async () => {
    if (!serviceId) return;
    setLoadingSlots(true);
    try {
      const params = new URLSearchParams({
        salonId: String(salonId),
        serviceId: String(serviceId),
        days: "14",
      });
      if (staffId) params.set("staffId", String(staffId));
      const response = await fetch(`/api/availability?${params.toString()}`, {
        cache: "no-store",
      });
      const json = (await response.json()) as { data?: AvailabilityPayload; error?: string };
      if (!response.ok || !json.data) {
        toast({ tone: "error", title: json.error ?? "دریافت زمان‌های خالی ناموفق بود" });
        return;
      }
      setAvailability(json.data);
      const firstOpen = json.data.days.findIndex((day) => day.slots.length > 0);
      setDayIndex(firstOpen >= 0 ? firstOpen : 0);
    } catch {
      toast({ tone: "error", title: "ارتباط با سرور برقرار نشد" });
    } finally {
      setLoadingSlots(false);
    }
  }, [salonId, serviceId, staffId]);

  useEffect(() => {
    if (open && step >= 2 && serviceId) void fetchAvailability();
  }, [fetchAvailability, open, serviceId, step]);

  useEffect(() => {
    if (open) document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = "";
    };
  }, [open]);

  const baseDeposit = service ? Math.round((service.price * depositPercent) / 100) : 0;
  const depositAmount = coupon ? coupon.depositAmount : baseDeposit;

  const applyCoupon = async () => {
    if (!serviceId || !couponCode.trim()) return;
    setCouponLoading(true);
    try {
      const response = await fetch("/api/coupons/validate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ code: couponCode, salonId, serviceId }),
      });
      const json = (await response.json()) as {
        ok?: boolean;
        error?: string;
        code?: string;
        discount?: number;
        finalTotal?: number;
        depositAmount?: number;
        description?: string;
      };
      if (!response.ok || !json.ok) {
        setCoupon(null);
        toast({ tone: "error", title: json.error ?? "کد تخفیف معتبر نیست" });
        return;
      }
      setCoupon({
        code: json.code ?? couponCode,
        discount: json.discount ?? 0,
        finalTotal: json.finalTotal ?? 0,
        depositAmount: json.depositAmount ?? 0,
        description: json.description ?? "",
      });
      toast({ tone: "success", title: "کد تخفیف اعمال شد", description: json.description });
    } catch {
      toast({ tone: "error", title: "ارتباط با سرور برقرار نشد" });
    } finally {
      setCouponLoading(false);
    }
  };
  const selectedDay = availability?.days[dayIndex];
  const selectedSlot = selectedDay?.slots.find((slot) => slot.start === slotStart) ?? null;

  const persistDraft = () => {
    window.sessionStorage.setItem(
      PENDING_KEY,
      JSON.stringify({ salonId, serviceId, staffId, slotStart, note }),
    );
  };

  const submit = async () => {
    if (!serviceId || !slotStart) return;

    if (!user) {
      persistDraft();
      toast({ tone: "info", title: "برای نهایی‌کردن رزرو وارد شوید" });
      router.push(`/auth/login?next=${encodeURIComponent(`${pathname}?book=1`)}`);
      return;
    }

    setSubmitting(true);
    try {
      const response = await fetch("/api/appointments", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          salonId,
          serviceId,
          staffId: staffId ?? undefined,
          startsAt: slotStart,
          note: note || undefined,
          couponCode: coupon?.code || undefined,
        }),
      });
      const json = (await response.json()) as {
        ok?: boolean;
        error?: string;
        code?: string;
        data?: { id: number; depositAmount: number };
      };

      if (response.status === 401) {
        persistDraft();
        router.push(`/auth/login?next=${encodeURIComponent(`${pathname}?book=1`)}`);
        return;
      }

      if (!response.ok || !json.ok || !json.data) {
        toast({
          tone: "error",
          title: json.error ?? "ثبت رزرو ناموفق بود",
          description: json.code === "conflict" ? "لطفاً زمان دیگری انتخاب کنید." : undefined,
        });
        if (json.code === "conflict") {
          setSlotStart(null);
          await fetchAvailability();
        }
        return;
      }

      const appointmentId = json.data.id;

      if (json.data.depositAmount > 0) {
        const payResponse = await fetch("/api/payments/request", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ appointmentId }),
        });
        const payJson = (await payResponse.json()) as { payUrl?: string; error?: string };

        if (payResponse.ok && payJson.payUrl) {
          window.location.href = payJson.payUrl;
          return;
        }

        toast({
          tone: "warning",
          title: "اتصال به درگاه ممکن نشد",
          description: payJson.error ?? "می‌توانید از صفحه رزرو دوباره پرداخت کنید.",
        });
      }

      router.push(`/booking/${appointmentId}/confirmation`);
      router.refresh();
    } catch {
      toast({ tone: "error", title: "ارتباط با سرور برقرار نشد" });
    } finally {
      setSubmitting(false);
    }
  };

  if (!open) return null;

  return (
    <AnimatePresence>
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        className="fixed inset-0 z-[95] flex items-end justify-center bg-[#1f1f1f]/60 backdrop-blur-sm sm:items-center"
        role="dialog"
        aria-modal="true"
        aria-label={`رزرو نوبت ${salonName}`}
      >
        <motion.div
          initial={{ y: 40, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          exit={{ y: 30, opacity: 0 }}
          transition={{ duration: 0.24 }}
          className="flex max-h-[92dvh] w-full max-w-2xl flex-col overflow-hidden rounded-t-[28px] bg-white pb-[env(safe-area-inset-bottom)] sm:rounded-3xl sm:pb-0"
        >
          <div className="flex items-center justify-between border-b border-line px-5 py-4">
            <div>
              <p className="text-[13px] font-bold text-ink">رزرو نوبت — {salonName}</p>
              <p className="mt-0.5 text-[11px] text-muted">
                مرحله {toFa(step + 1)} از {toFa(STEPS.length)}: {STEPS[step]}
              </p>
            </div>
            <button
              type="button"
              onClick={onClose}
              className="flex size-9 items-center justify-center rounded-full text-muted transition-colors hover:bg-cream hover:text-primary"
              aria-label="بستن"
            >
              <X className="size-5" />
            </button>
          </div>

          <ol className="flex items-center gap-1 border-b border-line bg-cream px-5 py-3">
            {STEPS.map((label, index) => (
              <li key={label} className="flex flex-1 items-center gap-1">
                <span
                  className={cn(
                    "flex size-6 items-center justify-center rounded-full text-[11px] transition-colors",
                    index < step
                      ? "bg-primary text-white"
                      : index === step
                        ? "bg-primary/15 font-medium text-primary ring-2 ring-primary"
                        : "bg-white text-muted",
                  )}
                >
                  {index < step ? <Check className="size-3" aria-hidden /> : toFa(index + 1)}
                </span>
                <span
                  className={cn(
                    "hidden text-[11px] sm:inline",
                    index === step ? "font-medium text-primary" : "text-muted",
                  )}
                >
                  {label}
                </span>
                {index < STEPS.length - 1 ? (
                  <span className="h-px flex-1 bg-line" />
                ) : null}
              </li>
            ))}
          </ol>

          <div className="flex-1 overflow-y-auto px-5 py-4">
            {step === 0 ? (
              <ul className="space-y-2">
                {services.map((item) => (
                  <li key={item.id}>
                    <button
                      type="button"
                      onClick={() => {
                        setServiceId(item.id);
                        setSlotStart(null);
                        setStep(1);
                      }}
                      className={cn(
                        "flex w-full items-center justify-between gap-3 rounded-2xl border p-4 text-right transition-colors",
                        serviceId === item.id
                          ? "border-primary bg-secondary-soft"
                          : "border-line hover:border-secondary",
                      )}
                    >
                      <span>
                        <span className="block text-[13px] font-medium text-ink">{item.name}</span>
                        <span className="mt-1 flex items-center gap-2 text-[11px] text-muted">
                          <Clock className="size-3" aria-hidden />
                          {formatDuration(item.durationMinutes)}
                          {item.categoryName ? ` · ${item.categoryName}` : ""}
                        </span>
                      </span>
                      <span className="shrink-0 text-[12px] font-medium text-primary">
                        {formatToman(item.price)}
                      </span>
                    </button>
                  </li>
                ))}
              </ul>
            ) : null}

            {step === 1 ? (
              <div className="space-y-2">
                <button
                  type="button"
                  onClick={() => {
                    setStaffId(null);
                    setSlotStart(null);
                    setStep(2);
                  }}
                  className={cn(
                    "flex w-full items-center gap-3 rounded-2xl border p-4 text-right transition-colors",
                    staffId === null ? "border-primary bg-secondary-soft" : "border-line hover:border-secondary",
                  )}
                >
                  <span className="flex size-11 items-center justify-center rounded-full bg-primary/10 text-primary">
                    <Sparkles className="size-5" aria-hidden />
                  </span>
                  <span>
                    <span className="block text-[13px] font-medium text-ink">
                      هر متخصص در دسترس
                    </span>
                    <span className="text-[11px] text-muted">
                      بیشترین زمان خالی — سیستم بهترین متخصص آزاد را انتخاب می‌کند
                    </span>
                  </span>
                </button>

                {staff.map((member) => (
                  <button
                    key={member.id}
                    type="button"
                    onClick={() => {
                      setStaffId(member.id);
                      setSlotStart(null);
                      setStep(2);
                    }}
                    className={cn(
                      "flex w-full items-center gap-3 rounded-2xl border p-4 text-right transition-colors",
                      staffId === member.id
                        ? "border-primary bg-secondary-soft"
                        : "border-line hover:border-secondary",
                    )}
                  >
                    <span className="relative size-11 shrink-0 overflow-hidden rounded-full border border-secondary">
                      {member.avatarUrl ? (
                        <Image
                          src={member.avatarUrl}
                          alt={member.name}
                          fill
                          sizes="44px"
                          className="object-cover"
                        />
                      ) : (
                        <span className="flex size-full items-center justify-center bg-cream text-primary">
                          <UserRound className="size-5" aria-hidden />
                        </span>
                      )}
                    </span>
                    <span>
                      <span className="block text-[13px] font-medium text-ink">{member.name}</span>
                      <span className="text-[11px] text-muted">{member.specialty}</span>
                    </span>
                  </button>
                ))}
              </div>
            ) : null}

            {step === 2 ? (
              <div>
                {loadingSlots ? (
                  <p className="flex items-center justify-center gap-2 py-10 text-[12px] text-muted">
                    <Loader2 className="size-4 animate-spin text-primary" aria-hidden />
                    در حال محاسبه زمان‌های خالی...
                  </p>
                ) : !availability || availability.days.every((day) => day.slots.length === 0) ? (
                  <p className="rounded-2xl border border-dashed border-secondary bg-cream p-6 text-center text-[12px] text-muted">
                    برای دو هفته آینده زمان خالی وجود ندارد. متخصص دیگری را امتحان کنید.
                  </p>
                ) : (
                  <>
                    <div className="no-scrollbar -mx-1 mb-4 flex gap-2 overflow-x-auto px-1">
                      {availability.days.map((day, index) => {
                        const date = new Date(`${day.date}T00:00:00`);
                        const disabled = day.slots.length === 0;
                        return (
                          <button
                            key={day.date}
                            type="button"
                            disabled={disabled}
                            onClick={() => {
                              setDayIndex(index);
                              setSlotStart(null);
                            }}
                            className={cn(
                              "flex w-[92px] shrink-0 flex-col items-center gap-1 rounded-2xl border px-2 py-3 text-center transition-colors",
                              index === dayIndex
                                ? "border-primary bg-primary text-white"
                                : "border-line bg-white text-ink hover:border-primary",
                              disabled && "cursor-not-allowed opacity-40 hover:border-line",
                            )}
                          >
                            <span className="text-[11px]">{day.weekday}</span>
                            <span className="text-[12px] font-medium">
                              {formatJalali(date, false)}
                            </span>
                            <span className="text-[10px] opacity-80">
                              {disabled ? "تکمیل" : `${toFa(day.slots.length)} زمان`}
                            </span>
                          </button>
                        );
                      })}
                    </div>

                    <div className="grid grid-cols-3 gap-2 sm:grid-cols-4">
                      {selectedDay?.slots.map((slot) => (
                        <button
                          key={slot.start}
                          type="button"
                          onClick={() => setSlotStart(slot.start)}
                          className={cn(
                            "h-10 rounded-xl border text-[13px] transition-colors",
                            slotStart === slot.start
                              ? "border-primary bg-primary text-white"
                              : "border-line bg-white text-ink hover:border-primary hover:text-primary",
                          )}
                        >
                          {toFa(slot.label)}
                        </button>
                      ))}
                    </div>
                  </>
                )}
              </div>
            ) : null}

            {step === 3 ? (
              <div className="space-y-4">
                <ul className="divide-y divide-line/70 overflow-hidden rounded-2xl border border-line text-[12px]">
                  <li className="flex items-center justify-between px-4 py-3">
                    <span className="text-muted">خدمت</span>
                    <span className="font-medium text-ink">{service?.name ?? "-"}</span>
                  </li>
                  <li className="flex items-center justify-between px-4 py-3">
                    <span className="text-muted">متخصص</span>
                    <span className="text-ink">
                      {staffId
                        ? (staff.find((member) => member.id === staffId)?.name ?? "-")
                        : "هر متخصص در دسترس"}
                    </span>
                  </li>
                  <li className="flex items-center justify-between px-4 py-3">
                    <span className="text-muted">زمان</span>
                    <span className="text-ink">
                      {slotStart
                        ? `${formatJalali(new Date(slotStart))} — ساعت ${toFa(
                            selectedSlot?.label ??
                              new Date(slotStart).toTimeString().slice(0, 5),
                          )}`
                        : "-"}
                    </span>
                  </li>
                  <li className="flex items-center justify-between px-4 py-3">
                    <span className="text-muted">مدت خدمت</span>
                    <span className="text-ink">
                      {service ? formatDuration(service.durationMinutes) : "-"}
                    </span>
                  </li>
                  <li className="flex items-center justify-between px-4 py-3">
                    <span className="text-muted">مبلغ کل</span>
                    <span className="text-ink">{service ? formatToman(service.price) : "-"}</span>
                  </li>
                  {coupon ? (
                    <li className="flex items-center justify-between px-4 py-3 text-success">
                      <span>تخفیف ({coupon.code})</span>
                      <span>- {formatToman(coupon.discount)}</span>
                    </li>
                  ) : null}
                  <li className="flex items-center justify-between bg-cream px-4 py-3">
                    <span className="text-muted">
                      بیعانه ({toFa(depositPercent)}٪) — پرداخت آنلاین
                    </span>
                    <span className="font-bold text-primary">{formatToman(depositAmount)}</span>
                  </li>
                </ul>

                <div className="flex items-center gap-2">
                  <input
                    value={couponCode}
                    onChange={(event) => {
                      setCouponCode(event.target.value.toUpperCase());
                      if (coupon) setCoupon(null);
                    }}
                    dir="ltr"
                    placeholder="کد تخفیف"
                    aria-label="کد تخفیف"
                    className="h-10 flex-1 rounded-xl border border-line px-3 text-left text-[12px] uppercase outline-none focus:border-primary"
                  />
                  <Button
                    type="button"
                    size="sm"
                    variant="secondary"
                    loading={couponLoading}
                    disabled={!couponCode.trim()}
                    onClick={() => void applyCoupon()}
                  >
                    {coupon ? "اعمال شد ✓" : "اعمال کد"}
                  </Button>
                </div>

                <label className="block">
                  <span className="mb-1 block text-[12px] text-muted">
                    توضیح برای سالن (اختیاری)
                  </span>
                  <textarea
                    value={note}
                    onChange={(event) => setNote(event.target.value.slice(0, 500))}
                    rows={2}
                    className="w-full rounded-2xl border border-line p-3 text-[12px] text-ink outline-none focus:border-primary"
                    placeholder="مثلاً: حساسیت پوستی دارم"
                  />
                </label>

                <div className="rounded-2xl bg-warning-soft p-4 text-[11px] leading-6 text-warning">
                  <p className="font-medium">قوانین کنسلی</p>
                  <p>
                    لغو رزرو تا ۲۴ ساعت پیش از زمان نوبت = بازگشت کامل بیعانه. کمتر از ۲۴ ساعت =
                    بیعانه بازگردانده نمی‌شود. در صورت عدم پرداخت تا ۱۰ دقیقه، زمان رزرو آزاد
                    می‌شود.
                  </p>
                </div>
              </div>
            ) : null}
          </div>

          <div className="flex items-center justify-between gap-3 border-t border-line px-5 py-4">
            <button
              type="button"
              onClick={() => (step === 0 ? onClose() : setStep((value) => value - 1))}
              className="inline-flex items-center gap-1 text-[12px] text-muted transition-colors hover:text-primary"
            >
              <ChevronLeft className="size-4 rotate-180" aria-hidden />
              {step === 0 ? "انصراف" : "مرحله قبل"}
            </button>

            {step < 3 ? (
              <Button
                onClick={() => setStep((value) => value + 1)}
                disabled={(step === 0 && !serviceId) || (step === 2 && !slotStart)}
                icon={<CalendarDays className="size-4" aria-hidden />}
              >
                ادامه
              </Button>
            ) : (
              <Button
                onClick={() => void submit()}
                loading={submitting}
                disabled={!slotStart || !serviceId}
                icon={<CreditCard className="size-4" aria-hidden />}
              >
                {depositAmount > 0 ? `پرداخت ${formatToman(depositAmount)}` : "ثبت نهایی رزرو"}
              </Button>
            )}
          </div>
        </motion.div>
      </motion.div>
    </AnimatePresence>
  );
}
