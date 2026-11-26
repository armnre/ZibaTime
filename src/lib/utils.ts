import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

const PERSIAN_DIGITS = ["۰", "۱", "۲", "۳", "۴", "۵", "۶", "۷", "۸", "۹"];

/** Converts every latin digit of a string/number into its Persian counterpart. */
export function toFa(value: string | number): string {
  return String(value).replace(/\d/g, (digit) => PERSIAN_DIGITS[Number(digit)]);
}

/** 250000 -> «۲۵۰,۰۰۰ تومان» */
export function formatToman(amount: number, withSuffix = true): string {
  const formatted = toFa(amount.toLocaleString("en-US"));
  return withSuffix ? `${formatted} تومان` : formatted;
}

/** 90 -> «۱ ساعت و ۳۰ دقیقه» */
export function formatDuration(minutes: number): string {
  const hours = Math.floor(minutes / 60);
  const rest = minutes % 60;
  if (hours && rest) return `${toFa(hours)} ساعت و ${toFa(rest)} دقیقه`;
  if (hours) return `${toFa(hours)} ساعت`;
  return `${toFa(rest)} دقیقه`;
}

/* -------------------------------------------------------------------------- */
/*                        Jalali (Solar Hijri) date helpers                   */
/* -------------------------------------------------------------------------- */

export const JALALI_MONTHS = [
  "فروردین",
  "اردیبهشت",
  "خرداد",
  "تیر",
  "مرداد",
  "شهریور",
  "مهر",
  "آبان",
  "آذر",
  "دی",
  "بهمن",
  "اسفند",
];

export const JALALI_WEEKDAYS = ["ش", "ی", "د", "س", "چ", "پ", "ج"];

function div(a: number, b: number) {
  return Math.floor(a / b);
}

/** Gregorian -> Jalali (jalaali-js algorithm) */
export function toJalali(date: Date): { jy: number; jm: number; jd: number } {
  const gy = date.getFullYear();
  const gm = date.getMonth() + 1;
  const gd = date.getDate();
  const g_d_m = [0, 31, 59, 90, 120, 151, 181, 212, 243, 273, 304, 334];
  let jy = gy <= 1600 ? 0 : 979;
  const gy2 = gy <= 1600 ? gy - 621 : gy - 1600;
  const gy3 = gm > 2 ? gy2 + 1 : gy2;
  let days =
    365 * gy2 +
    div(gy3 + 3, 4) -
    div(gy3 + 99, 100) +
    div(gy3 + 399, 400) -
    80 +
    gd +
    g_d_m[gm - 1];
  jy += 33 * div(days, 12053);
  days %= 12053;
  jy += 4 * div(days, 1461);
  days %= 1461;
  if (days > 365) {
    jy += div(days - 1, 365);
    days = (days - 1) % 365;
  }
  const jm = days < 186 ? 1 + div(days, 31) : 7 + div(days - 186, 30);
  const jd = 1 + (days < 186 ? days % 31 : (days - 186) % 30);
  return { jy, jm, jd };
}

/** «۲۸ اردیبهشت ۱۴۰۳» */
export function formatJalali(date: Date, withYear = true): string {
  const { jy, jm, jd } = toJalali(date);
  return withYear
    ? `${toFa(jd)} ${JALALI_MONTHS[jm - 1]} ${toFa(jy)}`
    : `${toFa(jd)} ${JALALI_MONTHS[jm - 1]}`;
}

/** Relative Persian time, used for reviews & stories. */
export function relativeTimeFa(date: Date): string {
  const diff = Date.now() - date.getTime();
  const minutes = Math.round(diff / 60000);
  if (minutes < 1) return "همین الان";
  if (minutes < 60) return `${toFa(minutes)} دقیقه پیش`;
  const hours = Math.round(minutes / 60);
  if (hours < 24) return `${toFa(hours)} ساعت پیش`;
  const days = Math.round(hours / 24);
  if (days < 30) return `${toFa(days)} روز پیش`;
  const months = Math.round(days / 30);
  if (months < 12) return `${toFa(months)} ماه پیش`;
  return `${toFa(Math.round(months / 12))} سال پیش`;
}

/** Remaining lifetime of a story, e.g. «۷ ساعت مانده» */
export function remainingTimeFa(expiresAt: Date): string {
  const diff = expiresAt.getTime() - Date.now();
  if (diff <= 0) return "منقضی شده";
  const hours = Math.floor(diff / 3_600_000);
  if (hours >= 1) return `${toFa(hours)} ساعت مانده`;
  return `${toFa(Math.max(1, Math.round(diff / 60_000)))} دقیقه مانده`;
}

export const STORY_CATEGORY_LABELS: Record<string, string> = {
  discount: "تخفیف",
  new_service: "خدمت جدید",
  portfolio: "نمونه‌کار",
  announcement: "اطلاعیه",
};

export const WEEK_DAYS_FA = [
  "شنبه",
  "یکشنبه",
  "دوشنبه",
  "سه‌شنبه",
  "چهارشنبه",
  "پنجشنبه",
  "جمعه",
];
