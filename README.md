# زیبا تایم (Beauty Time) — فاز ۱ + ۲ + ۳

پلتفرم رزرو آنلاین نوبت سالن‌های زیبایی، آرایشگاه‌ها و کلینیک‌های زیبایی در ایران؛ کاملاً فارسی و راست‌به‌چپ (RTL).

- **فاز ۱ (تحویل‌شده):** معماری پایه، سیستم دیزاین، صفحه اصلی، صفحه عمومی هر کسب‌وکار (`/[slug]`)، استوری با انقضای واقعی، دیتابیس و seed واقعی.
- **فاز ۲ (تحویل‌شده):** مارکت‌پلیس `/search`، موتور محاسبه زمان خالی، جریان کامل رزرو، پرداخت بیعانه زرین‌پال، کنسلی و بازگشت وجه، احراز هویت OTP، اعلان‌ها و تست Unit.
- **فاز ۳ (این نسخه):** Customer Dashboard تب‌بندی‌شده، Business Dashboard کامل (تقویم، خدمات، متخصص، استوری با آپلود واقعی، کوپن، مشتری‌ها، کیف پول و تسویه)، Check-in/تکمیل خدمت با QR، ثبت نظر واقعی با بازمحاسبه زنده امتیاز، یادآوری خودکار (Cron محافظت‌شده) + پیامک، کوپن تخفیف در جریان رزرو، Follow، تکمیل پروفایل، تست E2E.

---

## 🧱 استک فنی

| لایه | فناوری |
| --- | --- |
| فرانت‌اند | Next.js 16 (App Router) + TypeScript + Tailwind CSS 4 |
| بک‌اند | Route Handlers همان Next.js + Middleware |
| دیتابیس | PostgreSQL + **Drizzle ORM** |
| اعتبارسنجی | **Zod** روی تمام بدنه‌ها و query paramهای API |
| احراز هویت | OTP پیامکی + کوکی Session امضاشده (HMAC-SHA256، HttpOnly) |
| پرداخت | زرین‌پال (Sandbox / Production) |
| تست | Vitest (Unit) |
| فونت | IRANSans (self-hosted؛ فالبک متن‌باز Vazirmatn به‌صورت لوکال) |
| آیکن / انیمیشن / State | Lucide · Framer Motion · Zustand |

---

## 🚀 اجرا

```bash
npm install
cp .env.example .env

npm run db:push     # ساخت/به‌روزرسانی جداول (drizzle-kit push)
npm run seed        # داده واقعی: سالن‌ها، خدمات، استوری، رزروهای نمونه
npm run dev         # http://localhost:3000

npm run test        # تست‌های Unit (موتور زمان خالی + جلوگیری از Double Booking)
npm run build && npm run start
```

**کاربران نمونه (OTP در کنسول سرور چاپ می‌شود و تا وقتی `SMS_PROVIDER` تنظیم نشده در پاسخ API به‌عنوان `devCode` هم برمی‌گردد):**

| نقش | شماره | دسترسی |
| --- | --- | --- |
| مشتری | `09122220001` | `/account` — نوبت‌ها، نظر، پرداخت‌ها، اعلان، پروفایل |
| صاحب کسب‌وکار | `09121110001` | `/business/dashboard` — مالک «سالن زیبایی ماهور» |

کوپن‌های نمونه: `WELCOME10` (سراسری) · `MAHOOR20` (سالن ماهور) · `SPA150` (اسپا آرامش، حداقل سفارش ۱٬۰۰۰٬۰۰۰)

```bash
npm run test:e2e:install   # یک‌بار: دانلود Chromium
npm run build && npm run start &
npm run test:e2e            # مسیر کامل رزرو + جلوگیری از Double Booking (Playwright)
```

---

## ✅ رفع نواقص فاز ۱ (بخش اول سند فاز ۲)

| # | نقص | وضعیت |
| --- | --- | --- |
| ۱ | نبود تصاویر واقعی | ✅ کل تصاویر در `public/images/**` موجود، بازفشرده‌سازی‌شده (کاهش ~۶۰٪ حجم) و نسخه `.webp` هم تولید شده. همه مطابق «قانون محتوای تصویری» (پوشش محجبه، فضای سالن ایرانی) |
| ۲ | نبود احراز هویت | ✅ جریان کامل OTP: جدول `otp_codes` (کد **هش‌شده**، انقضا، شمارش تلاش)، Abstraction پیامک (`sendOtp`) با Provider های Log/Kavenegar/Ghasedak، Session کوکی HttpOnly امضاشده، صفحات `/auth/login` و تکمیل پروفایل، Middleware محافظت مسیرها |
| ۳ | علاقه‌مندی تزئینی | ✅ جدول `favorites` + `GET/POST/DELETE /api/favorites` + دکمه قلب واقعی (نیازمند ورود) + نمایش در `/account` |
| ۴ | خبرنامه ساختگی | ✅ جدول `newsletter_subscribers` + `POST /api/newsletter` با یکتایی ایمیل |
| ۵ | آماده‌سازی Production | ✅ `next.config.ts` با CSP، X-Frame-Options، HSTS، Permissions-Policy، تنظیمات AVIF/WebP و کش؛ Zod روی همه APIها؛ Rate Limiting دو لایه (Middleware + سرویس داخلی) روی OTP/پرداخت/رزرو |
| ۶ | نبود تست | ✅ ۱۷ تست Unit در `tests/` برای Availability Engine و جلوگیری از Double Booking |

---

## 🗂️ ساختار (feature-based)

```
src/
├── app/
│   ├── page.tsx                              # صفحه اصلی
│   ├── search/page.tsx                       # 🆕 مارکت‌پلیس با فیلتر
│   ├── [slug]/page.tsx                       # صفحه عمومی کسب‌وکار + JSON-LD
│   ├── auth/login|verify                     # 🆕 جریان OTP
│   ├── booking/[id]/confirmation             # 🆕 تأییدیه رزرو + QR + ics
│   ├── account/page.tsx                      # 🆕 نوبت‌ها و علاقه‌مندی‌های مشتری
│   ├── design-system/page.tsx
│   └── api/…                                 # همه Route Handlerها
├── features/
│   ├── auth/            # فرم OTP، Session Store (Zustand)
│   ├── booking/         # ویزارد رزرو، Host، لغو، پرداخت مجدد
│   ├── search/          # نوار فیلتر مارکت‌پلیس
│   ├── home/ salon/ salons/ stories/ design-system/
├── server/
│   ├── availability.ts  # 🆕 موتور زمان خالی (لایه دیتابیس)
│   ├── booking.ts       # 🆕 ثبت اتمیک رزرو، کنسلی، ics
│   ├── payments/zarinpal.ts  # 🆕 درگاه
│   ├── auth/{session,otp}.ts # 🆕
│   ├── notifications.ts # 🆕 notifyUser()
│   ├── rate-limit.ts    # 🆕
│   ├── sms.ts           # 🆕 Abstraction پیامک
│   └── queries.ts       # کوئری‌های صفحه اصلی + searchMarketplace
├── lib/
│   ├── scheduling.ts    # 🆕 هسته خالص محاسبه اسلات (تست‌پذیر، بدون DB)
│   ├── validation.ts    # 🆕 Schemaهای Zod
│   └── utils.ts         # اعداد فارسی، تومان، تاریخ شمسی
├── db/{schema,index,seed}.ts
└── middleware.ts        # 🆕 Rate limit + محافظت مسیرها
```

---

## 🧠 موتور محاسبه زمان‌های خالی (Availability Engine)

`src/lib/scheduling.ts` (خالص) + `src/server/availability.ts` (دیتابیس):

1. ساعات کاری روز از `salons.workingHours` (JSON) خوانده می‌شود؛ روز تعطیل = بدون اسلات.
2. اسلات‌ها روی شبکه ۳۰ دقیقه‌ای ساخته می‌شوند و **پایان اسلات هرگز از ساعت بسته‌شدن عبور نمی‌کند** (`durationMinutes` خدمت لحاظ می‌شود).
3. رزروهای فعال (`pending`/`confirmed`/`checked_in`) از جدول `appointments` کم می‌شوند؛ تداخل به‌صورت نیمه‌باز محاسبه می‌شود (نوبت پشت‌سرهم مجاز است).
4. اگر متخصص انتخاب نشده باشد، اسلات فقط وقتی برگردانده می‌شود که **حداقل یک متخصص آزاد** داشته باشد (`availableStaffIds`).
5. رزرو `pending` پرداخت‌نشده فقط تا `holdExpiresAt` (۱۰ دقیقه) اسلات را اشغال می‌کند؛ `releaseExpiredHolds()` به‌صورت lazy پیش از هر محاسبه، آن‌ها را آزاد می‌کند.
6. حداقل فاصله رزرو از «اکنون» ۶۰ دقیقه است.

### جلوگیری از Double Booking — سه لایه
1. موتور بالا هرگز اسلات اشغال را پیشنهاد نمی‌دهد.
2. `createBooking()` داخل **یک Transaction** با `pg_advisory_xact_lock(salonId)` دوباره تداخل را چک و سپس درج می‌کند.
3. ایندکس یکتای دیتابیس `appointments_staff_slot_unique(staff_id, starts_at)` آخرین سد است (خطای duplicate key → پیام «این زمان هم‌اکنون رزرو شد»).

---

## 🔌 API

### عمومی (فاز ۱)
| متد | مسیر | توضیح |
| --- | --- | --- |
| GET | `/api/categories` | دسته‌بندی‌ها + تعداد خدمت |
| GET | `/api/salons?featured=&q=&city=&limit=` | لیست/جست‌وجوی ساده |
| GET | `/api/salons/:slug` | جزئیات کامل کسب‌وکار |
| GET | `/api/salons/:slug/stories` | استوری‌های غیرمنقضی |
| GET | `/api/stories/featured` | استوری فعال گروه‌بندی‌شده |
| POST | `/api/stories` | ثبت استوری (Zod) |
| GET | `/api/health` | health-check |

### فاز ۲
| متد | مسیر | توضیح |
| --- | --- | --- |
| GET | `/api/search?q=&city=&district=&category=&minPrice=&maxPrice=&minRating=&availableToday=1&sort=&page=` | مارکت‌پلیس با فیلتر و صفحه‌بندی |
| POST | `/api/auth/request-otp` | ارسال کد (Rate limit: ۵/۱۵دقیقه هر شماره) |
| POST | `/api/auth/verify-otp` | تأیید کد → ساخت Session |
| GET/PATCH | `/api/auth/me` | پروفایل کاربر جاری / تکمیل پروفایل |
| POST | `/api/auth/logout` | خروج |
| GET | `/api/availability?salonId=&serviceId=&staffId=&days=` | زمان‌های خالی واقعی |
| GET/POST | `/api/appointments` | نوبت‌های من / ثبت رزرو (اتمیک) |
| POST | `/api/appointments/:id/cancel` | لغو + محاسبه بازگشت وجه |
| GET | `/api/appointments/:id/ics` | خروجی تقویم (.ics) |
| POST | `/api/payments/request` | ساخت تراکنش و دریافت لینک درگاه |
| GET | `/api/payments/verify` | Callback زرین‌پال (تأیید و تغییر وضعیت) |
| GET/POST | `/api/favorites` | علاقه‌مندی‌ها (POST/DELETE) |
| POST | `/api/newsletter` | عضویت خبرنامه |
| GET/POST | `/api/notifications` | اعلان‌ها / علامت‌گذاری خوانده‌شده |

---

## 💳 تست پرداخت در حالت Sandbox

```env
ZARINPAL_SANDBOX=true
ZARINPAL_MERCHANT_ID=00000000-0000-0000-0000-000000000000   # هر UUID معتبر
NEXT_PUBLIC_SITE_URL=http://localhost:3000                   # مبنای callback
```

جریان:
1. در صفحه سالن روی «رزرو نوبت» بزنید → خدمت → متخصص → زمان (از موتور واقعی) → خلاصه.
2. اگر وارد نشده باشید، به `/auth/login` هدایت می‌شوید؛ انتخاب‌های شما در `sessionStorage` نگه داشته و بعد از ورود بازیابی می‌شود.
3. با کلیک روی «پرداخت بیعانه» رزرو با وضعیت `pending` ثبت و به `sandbox.zarinpal.com` هدایت می‌شوید.
4. پس از بازگشت، `/api/payments/verify` تراکنش را تأیید و وضعیت را به `confirmed` + `deposit_paid` تغییر می‌دهد و اعلان ثبت می‌کند.
5. اگر پرداخت لغو/ناموفق شود، به صفحه تأییدیه با پیام خطا برمی‌گردید و دکمه «پرداخت مجدد» فعال است؛ در صورت عدم پرداخت، اسلات پس از ۱۰ دقیقه آزاد می‌شود.

> اگر شبکه به زرین‌پال دسترسی نداشته باشد، API خطای شفاف «ارتباط با درگاه پرداخت برقرار نشد» برمی‌گرداند و رزرو در وضعیت `pending` باقی می‌ماند (بدون شبیه‌سازی موفقیت).

### سیاست کنسلی
- لغو **بیش از ۲۴ ساعت** قبل از نوبت → بازگشت کامل بیعانه (رکورد منفی در `payments` با وضعیت `refunded`).
- کمتر از ۲۴ ساعت → بدون بازگشت وجه.
- لغو فقط برای مالک رزرو (تطبیق `customerId` با Session) مجاز است.

---

## 🗄️ مدل داده

فاز ۱: `users` · `categories` · `salons` · `services` · `staff` · `reviews` · `stories`
فاز ۲: `appointments` (+ `holdExpiresAt`, `cancelledAt`, ایندکس یکتای اسلات) · `payments` · **`otp_codes`** · **`favorites`** · **`newsletter_subscribers`** · **`notifications`**

استوری‌ها همچنان با `expires_at > now()` در **SQL** فیلتر می‌شوند (نه در UI).

---

## 🔐 امنیت

- کوکی Session: `HttpOnly` + `SameSite=Lax` + `Secure` در Production + امضای HMAC-SHA256.
- کد OTP هرگز به‌صورت خام ذخیره نمی‌شود (SHA-256 با نمک `AUTH_SECRET`)، ۵ تلاش مجاز، انقضای ۳ دقیقه، کول‌داون ۶۰ ثانیه‌ای ارسال مجدد.
- Rate Limiting: Middleware (IP) + سرویس داخلی (IP و شماره/کاربر) روی OTP، پرداخت، رزرو، خبرنامه و استوری.
- هدرهای امنیتی سراسری: CSP، X-Frame-Options، X-Content-Type-Options، Referrer-Policy، Permissions-Policy، HSTS (فقط Production).
- تمام ورودی‌های API با Zod اعتبارسنجی می‌شوند.

---

## 🧪 تست

```bash
npm run test
```
- `tests/availability.test.ts` — شبکه اسلات، ساعت کاری/تعطیل، عبور نکردن از ساعت بسته‌شدن، حذف اسلات اشغال، «هر متخصص در دسترس»، حداقل فاصله زمانی.
- `tests/double-booking.test.ts` — تداخل کامل/جزئی، مجاز بودن نوبت پشت‌سرهم، تفکیک بر اساس متخصص، هم‌خوانی خروجی موتور با شرط تداخل، سناریوی رقابت دو کاربر روی یک اسلات.

---

## 🇮🇷 قانون محتوای تصویری

تمام تصاویر (`public/images/**`) با پوشش مناسب و محجبه و فضای سالن‌های ایرانی تولید شده‌اند، لوکال سرو می‌شوند و هیچ تصویر تصادفی از سرویس‌های خارجی استفاده نشده است.

---

## 🆕 فاز ۳ — چه چیزهایی اضافه شد

### رفع نواقص باقی‌مانده
| # | مورد | وضعیت |
| --- | --- | --- |
| ۱ | تصاویر واقعی | ✅ هر سالن ۱ کاور + ۴ تا ۶ تصویر گالری، ۶ آواتار متخصص، ۷ تصویر استوری — همه فایل واقعی در `public/images/**` (+ نسخه WebP) و مطابق قانون محتوای تصویری |
| ۲ | تکمیل پروفایل | ✅ کاربر جدید بعد از OTP به `/auth/complete-profile` هدایت می‌شود؛ `PATCH /api/auth/profile` (Zod)؛ تب «پروفایل» در `/account` |
| ۳ | تست E2E | ✅ `tests/e2e/booking.spec.ts` (Playwright): سالن → خدمت → متخصص → زمان واقعی → کوپن → پرداخت Sandbox → تأییدیه + سناریوی Double Booking |
| ۴ | بازبینی | ✅ build/typecheck بدون خطا؛ جریان جست‌وجو/رزرو/لغو/پرداخت/پذیرش با seed تست شد؛ سقف Rate Limit برای توسعه منطقی است (OTP: ۸ درخواست/۱۰ دقیقه هر IP) |

### Customer Dashboard — `/account?tab=…`
`appointments` (پیش‌رو + تاریخچه + **ثبت نظر** برای نوبت‌های انجام‌شده) · `favorites` (ذخیره‌شده‌ها + دنبال‌شده‌ها) · `payments` (تاریخچه `payments` با لینک رسید) · `notifications` (لیست کامل + خوانده‌شده) · `profile` (نام/ایمیل/آواتار)

### Business Dashboard — `/business/*` (نقش `business` یا `admin`)
| مسیر | قابلیت |
| --- | --- |
| `/business/dashboard` | کارت‌های آماری، نمودار ۳۰ روز، تقویم روزانه/هفتگی با فیلتر متخصص، دکمه پذیرش/تکمیل روی هر نوبت |
| `/business/checkin` | ورود کد نوبت یا محتوای QR (`ZIBATIME|کد|id`) → پذیرش → تکمیل خدمت |
| `/business/services` | افزودن/ویرایش/غیرفعال‌سازی خدمت |
| `/business/staff` | افزودن/ویرایش متخصص + ساعات کاری هر متخصص |
| `/business/stories` | فرم انتشار استوری با **آپلود واقعی فایل** (تبدیل به WebP در `public/uploads/stories`) یا انتخاب از گالری، پیش‌نمایش، دسته و مدت انقضا؛ اعلان به دنبال‌کنندگان |
| `/business/coupons` | ساخت کوپن مخصوص سالن (درصدی/مبلغی، سقف، حداقل سفارش، محدودیت استفاده، انقضا) |
| `/business/customers` | لیست مشتریان با تعداد مراجعه و مجموع خرید |
| `/business/wallet` | موجودی زنده (جمع `wallet_transactions`)، کارمزد پلتفرم (`PLATFORM_FEE_PERCENT`)، تاریخچه، **درخواست برداشت** به شبا |

### Check-in و تکمیل خدمت
`POST /api/appointments/:id/checkin` (`confirmed → checked_in`) و `POST /api/appointments/:id/complete` (`checked_in → completed`) — فقط برای مالک همان سالن. در لحظه تکمیل، رکورد `earning` در `wallet_transactions` (ناخالص − کارمزد) ثبت می‌شود (idempotent).

### ثبت نظر واقعی
`POST /api/reviews` فقط برای نوبت `completed` متعلق به همان کاربر و یک‌بار برای هر نوبت (ایندکس یکتای `reviews.appointment_id`). پس از ثبت، `salons.rating/reviewCount` و امتیاز متخصص از جدول `reviews` **بازمحاسبه** می‌شود. نظرات صفحه سالن با `?reviews=صفحه` صفحه‌بندی شده‌اند.

### اعلان و یادآوری
- `notifyUser()` همیشه در DB ذخیره می‌کند و برای رویدادهای حیاتی (تأیید رزرو، یادآوری، لغو) از `sendSms` استفاده می‌کند.
- `GET/POST /api/cron/appointment-reminders` — محافظت‌شده با `CRON_SECRET` (هدر `x-cron-secret` یا `Authorization: Bearer`)؛ هر ۵–۱۵ دقیقه صدا زده شود. یادآوری `REMINDER_HOURS` ساعت قبل، یک‌بار برای هر نوبت (`reminderSentAt`).

```bash
curl -H "x-cron-secret: $CRON_SECRET" https://zibatime.com/api/cron/appointment-reminders
```

### کوپن در جریان رزرو
مرحله خلاصه رزرو فیلد «کد تخفیف» دارد → `POST /api/coupons/validate` → مبلغ کل/بیعانه با تخفیف نمایش داده می‌شود → هنگام ثبت رزرو کد **دوباره سمت سرور** اعتبارسنجی و روی `totalPrice/depositAmount` اعمال می‌شود (`discountAmount`, `couponId` روی `appointments`).

### Follow (جدا از Favorite)
جدول `follows` + `GET/POST/DELETE /api/follows` + دکمه «دنبال کردن» در هدر سالن. استوری سالن‌های دنبال‌شده در ردیف استوری صفحه اصلی اول نمایش داده می‌شود و انتشار استوری جدید برای دنبال‌کنندگان اعلان می‌سازد.

### API های جدید فاز ۳
| متد | مسیر |
| --- | --- |
| PATCH | `/api/auth/profile` |
| GET/POST | `/api/reviews` (`?salonId=&page=` عمومی، بدون پارامتر: نوبت‌های قابل نظردهی کاربر) |
| POST | `/api/coupons/validate` |
| GET/POST/DELETE | `/api/follows` |
| GET | `/api/payments/history` |
| POST | `/api/notifications/:id` (خوانده‌شده) |
| POST | `/api/appointments/:id/checkin` · `/complete` |
| GET/POST/PATCH | `/api/business/services` · `/api/business/staff` · `/api/business/coupons` |
| GET/POST/DELETE | `/api/business/stories` (JSON یا multipart) |
| POST | `/api/business/checkin` |
| GET | `/api/wallet/summary` · POST `/api/wallet/withdraw` |
| GET/POST | `/api/cron/appointment-reminders` (با Secret) |

### جداول جدید
`wallet_transactions` · `withdrawal_requests` · `coupons` · `follows` — و فیلدهای `appointments.{checkedInAt, completedAt, reminderSentAt, couponId, discountAmount}`, `reviews.appointmentId` (یکتا), `staff.workingHours`.

---

## 🧭 نقشه راه

- **فاز ۴:** پنل ادمین، Dispute، PWA، SEO پیشرفته، Audit Log، Analytics و سخت‌سازی نهایی Production.
