import { z } from "zod";

export const phoneSchema = z
  .string()
  .trim()
  .min(10, "شماره موبایل نامعتبر است")
  .max(20, "شماره موبایل نامعتبر است");

export const requestOtpSchema = z.object({
  phone: phoneSchema,
});

export const verifyOtpSchema = z.object({
  phone: phoneSchema,
  code: z
    .string()
    .trim()
    .regex(/^\d{5}$/, "کد تأیید باید ۵ رقم باشد"),
});

export const updateProfileSchema = z.object({
  fullName: z.string().trim().min(3, "نام و نام خانوادگی را کامل وارد کنید").max(120),
  email: z.string().trim().email("ایمیل نامعتبر است").max(160).optional().or(z.literal("")),
});

export const favoriteSchema = z.object({
  salonId: z.coerce.number().int().positive("شناسه سالن نامعتبر است"),
});

export const newsletterSchema = z.object({
  email: z.string().trim().email("ایمیل معتبر وارد کنید").max(180),
});

export const availabilityQuerySchema = z.object({
  salonSlug: z.string().trim().min(1).optional(),
  salonId: z.coerce.number().int().positive().optional(),
  serviceId: z.coerce.number().int().positive("خدمت را انتخاب کنید"),
  staffId: z.coerce.number().int().positive().optional(),
  from: z.string().trim().optional(),
  days: z.coerce.number().int().min(1).max(30).optional(),
});

export const createAppointmentSchema = z.object({
  salonId: z.coerce.number().int().positive(),
  serviceId: z.coerce.number().int().positive(),
  staffId: z.coerce.number().int().positive().nullable().optional(),
  startsAt: z.string().datetime({ offset: true }).or(z.string().min(10)),
  note: z.string().trim().max(500).optional(),
  couponCode: z.string().trim().max(40).optional(),
});

export const couponValidateSchema = z.object({
  code: z.string().trim().min(2, "کد تخفیف را وارد کنید").max(40),
  salonId: z.coerce.number().int().positive(),
  serviceId: z.coerce.number().int().positive(),
});

export const createReviewSchema = z.object({
  appointmentId: z.coerce.number().int().positive(),
  rating: z.coerce.number().int().min(1, "امتیاز باید بین ۱ تا ۵ باشد").max(5, "امتیاز باید بین ۱ تا ۵ باشد"),
  comment: z.string().trim().max(600).optional(),
});

export const followSchema = z.object({
  salonId: z.coerce.number().int().positive(),
});

export const withdrawalSchema = z.object({
  amount: z.coerce.number().int().min(100000, "حداقل مبلغ برداشت ۱۰۰,۰۰۰ تومان است"),
  iban: z
    .string()
    .trim()
    .toUpperCase()
    .regex(/^IR\d{24}$/, "شماره شبا باید با IR شروع شود و ۲۴ رقم داشته باشد"),
  accountHolder: z.string().trim().min(3, "نام صاحب حساب را وارد کنید").max(120),
});

const workingHourSchema = z.object({
  day: z.string().min(1),
  open: z.string().nullable(),
  close: z.string().nullable(),
  closed: z.boolean(),
});

export const serviceUpsertSchema = z.object({
  id: z.coerce.number().int().positive().optional(),
  name: z.string().trim().min(2, "نام خدمت را وارد کنید").max(160),
  description: z.string().trim().max(400).optional().or(z.literal("")),
  categoryId: z.coerce.number().int().positive().nullable().optional(),
  price: z.coerce.number().int().min(10000, "قیمت معتبر نیست"),
  durationMinutes: z.coerce.number().int().min(15).max(600),
  isActive: z.coerce.boolean().optional(),
});

export const staffUpsertSchema = z.object({
  id: z.coerce.number().int().positive().optional(),
  name: z.string().trim().min(2, "نام متخصص را وارد کنید").max(120),
  specialty: z.string().trim().min(2, "تخصص را وارد کنید").max(120),
  bio: z.string().trim().max(400).optional().or(z.literal("")),
  avatarUrl: z.string().trim().max(300).optional().or(z.literal("")),
  experienceYears: z.coerce.number().int().min(0).max(60).optional(),
  workingHours: z.array(workingHourSchema).optional(),
  isActive: z.coerce.boolean().optional(),
});

export const businessStorySchema = z.object({
  mediaUrl: z.string().trim().min(1, "تصویر استوری را انتخاب کنید").max(400),
  mediaType: z.enum(["image", "video"]).optional(),
  caption: z.string().trim().max(240).optional().or(z.literal("")),
  category: z.enum(["discount", "new_service", "portfolio", "announcement"]),
  ctaLabel: z.string().trim().max(60).optional().or(z.literal("")),
  ctaHref: z.string().trim().max(300).optional().or(z.literal("")),
  lifetimeHours: z.coerce.number().min(1).max(72).optional(),
});

export const couponUpsertSchema = z.object({
  code: z.string().trim().min(3, "کد باید حداقل ۳ کاراکتر باشد").max(40),
  type: z.enum(["percent", "amount"]),
  value: z.coerce.number().int().min(1),
  maxDiscount: z.coerce.number().int().min(0).optional(),
  minOrder: z.coerce.number().int().min(0).optional(),
  usageLimit: z.coerce.number().int().min(1).optional(),
  perUserLimit: z.coerce.number().int().min(0).max(20).optional(),
  expiresAt: z.string().trim().optional().or(z.literal("")),
});

export const checkinSchema = z.object({
  code: z.string().trim().min(2, "کد نوبت را وارد کنید").max(20),
});

export const cancelAppointmentSchema = z.object({
  reason: z.string().trim().max(300).optional(),
});

export const paymentRequestSchema = z.object({
  appointmentId: z.coerce.number().int().positive(),
});

export const createStorySchema = z.object({
  salonId: z.coerce.number().int().positive().optional(),
  salonSlug: z.string().trim().min(1).optional(),
  mediaUrl: z.string().trim().min(1, "آدرس رسانه استوری الزامی است"),
  mediaType: z.enum(["image", "video"]).optional(),
  caption: z.string().trim().max(240).optional(),
  category: z.enum(["discount", "new_service", "portfolio", "announcement"]).optional(),
  ctaLabel: z.string().trim().max(60).optional(),
  ctaHref: z.string().trim().max(300).optional(),
  lifetimeHours: z.coerce.number().min(1).max(168).optional(),
});

export const searchQuerySchema = z.object({
  q: z.string().trim().max(120).optional(),
  city: z.string().trim().max(60).optional(),
  district: z.string().trim().max(80).optional(),
  category: z.string().trim().max(80).optional(),
  minPrice: z.coerce.number().int().min(0).optional(),
  maxPrice: z.coerce.number().int().min(0).optional(),
  minRating: z.coerce.number().min(0).max(5).optional(),
  availableToday: z
    .union([z.literal("1"), z.literal("true"), z.literal("0"), z.literal("false")])
    .optional(),
  sort: z.enum(["popular", "rating", "cheapest", "newest"]).optional(),
  page: z.coerce.number().int().min(1).max(100).optional(),
  perPage: z.coerce.number().int().min(4).max(48).optional(),
});

export type SearchQuery = z.infer<typeof searchQuerySchema>;

/** Formats a ZodError into a single Persian message + a field map. */
export function formatZodError(error: z.ZodError) {
  const issues = error.issues;
  return {
    error: issues[0]?.message ?? "ورودی نامعتبر است",
    fields: Object.fromEntries(
      issues.map((issue) => [issue.path.join(".") || "form", issue.message]),
    ),
  };
}

export function parseSearchParams<T extends z.ZodTypeAny>(
  schema: T,
  searchParams: URLSearchParams | Record<string, string | string[] | undefined>,
): z.infer<T> | null {
  const raw =
    searchParams instanceof URLSearchParams
      ? Object.fromEntries(searchParams.entries())
      : Object.fromEntries(
          Object.entries(searchParams).map(([key, value]) => [
            key,
            Array.isArray(value) ? value[0] : value,
          ]),
        );
  const cleaned = Object.fromEntries(
    Object.entries(raw).filter(([, value]) => value !== undefined && value !== ""),
  );
  const result = schema.safeParse(cleaned);
  return result.success ? result.data : null;
}
