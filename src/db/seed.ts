import "dotenv/config";

import { sql } from "drizzle-orm";

import { db, pool } from "@/db";
import {
  appointments,
  auditLogs,
  categories,
  coupons,
  favorites,
  follows,
  newsletterSubscribers,
  notifications,
  payments,
  reviews,
  salons,
  services,
  staff,
  stories,
  supportMessages,
  supportTickets,
  users,
  walletTransactions,
  type WorkingHour,
} from "@/db/schema";

const HOURS_STANDARD: WorkingHour[] = [
  { day: "شنبه", open: "10:00", close: "21:00", closed: false },
  { day: "یکشنبه", open: "10:00", close: "21:00", closed: false },
  { day: "دوشنبه", open: "10:00", close: "21:00", closed: false },
  { day: "سه‌شنبه", open: "10:00", close: "21:00", closed: false },
  { day: "چهارشنبه", open: "10:00", close: "21:00", closed: false },
  { day: "پنجشنبه", open: "09:00", close: "22:00", closed: false },
  { day: "جمعه", open: null, close: null, closed: true },
];

const HOURS_CLINIC: WorkingHour[] = [
  { day: "شنبه", open: "09:00", close: "20:00", closed: false },
  { day: "یکشنبه", open: "09:00", close: "20:00", closed: false },
  { day: "دوشنبه", open: "09:00", close: "20:00", closed: false },
  { day: "سه‌شنبه", open: "09:00", close: "20:00", closed: false },
  { day: "چهارشنبه", open: "09:00", close: "20:00", closed: false },
  { day: "پنجشنبه", open: "09:00", close: "18:00", closed: false },
  { day: "جمعه", open: "14:00", close: "20:00", closed: false },
];

const IMAGES = {
  mahoor: "/images/salons/mahoor.jpg",
  avin: "/images/salons/avin.jpg",
  rose: "/images/salons/rose.jpg",
  nilo: "/images/salons/nilo.jpg",
  derma: "/images/salons/derma.jpg",
  spa: "/images/salons/spa.jpg",
  promo: "/images/stories/promo.jpg",
  staff1: "/images/staff/staff-1.jpg",
  staff2: "/images/staff/staff-2.jpg",
  staff3: "/images/staff/staff-3.jpg",
  staff4: "/images/staff/staff-4.jpg",
  staff5: "/images/staff/staff-5.jpg",
  staff6: "/images/staff/staff-6.jpg",
};

/** cover + 3 detail crops per salon (all derived from the approved image set) */
const galleryOf = (base: keyof typeof IMAGES, extra: string[] = []) => [
  IMAGES[base],
  `/images/salons/${base}-detail.jpg`,
  `/images/salons/${base}-warm.jpg`,
  `/images/salons/${base}-soft.jpg`,
  ...extra,
];
const storyOf = (base: string) => `/images/stories/${base}-story.jpg`;

const hours = (h: number) => h * 3_600_000;

async function main() {
  console.log("🌸 Seeding Beauty Time (زیبا تایم) database...");

  await db.execute(
    sql`TRUNCATE TABLE audit_logs, support_messages, support_tickets, withdrawal_requests, wallet_transactions, coupons, follows, notifications, newsletter_subscribers, favorites, otp_codes, payments, appointments, stories, reviews, staff, services, salons, categories, users RESTART IDENTITY CASCADE`,
  );

  /* ------------------------------- users ------------------------------- */
  const insertedUsers = await db
    .insert(users)
    .values([
      { fullName: "مدیر زیبا تایم", phone: "09120000000", email: "admin@zibatime.com", role: "admin" },
      { fullName: "مهسا رضایی", phone: "09121110001", email: "mahsa@example.com", role: "business" },
      { fullName: "الهام کریمی", phone: "09121110002", email: "elham@example.com", role: "business" },
      { fullName: "زهرا موسوی", phone: "09121110003", email: "zahra@example.com", role: "business" },
      { fullName: "نگین شریفی", phone: "09121110004", email: "negin@example.com", role: "business" },
      { fullName: "سارا محمدی", phone: "09122220001", email: "sara@example.com", role: "customer" },
      { fullName: "فاطمه احمدی", phone: "09122220002", email: "fateme@example.com", role: "customer" },
      { fullName: "نرگس قاسمی", phone: "09122220003", email: "narges@example.com", role: "customer" },
      { fullName: "شیما یوسفی", phone: "09122220004", email: "shima@example.com", role: "customer" },
      { fullName: "پریسا نوری", phone: "09122220005", email: "parisa@example.com", role: "customer" },
      { fullName: "مریم دانشور", phone: "09122220006", email: "maryam@example.com", role: "customer" },
      { fullName: "هستی جعفری", phone: "09122220007", email: "hasti@example.com", role: "customer" },
      { fullName: "آیدا سلطانی", phone: "09122220008", email: "aida@example.com", role: "customer" },
    ])
    .returning();

  const owners = insertedUsers.filter((user) => user.role === "business");
  const customers = insertedUsers.filter((user) => user.role === "customer");

  /* ----------------------------- categories ----------------------------- */
  const insertedCategories = await db
    .insert(categories)
    .values([
      {
        slug: "hair",
        name: "مو",
        icon: "scissors",
        description: "کوتاهی، رنگ، مش، کراتین و درمان مو",
        accentFrom: "#FBC8D8",
        accentTo: "#D63384",
        sortOrder: 1,
      },
      {
        slug: "skin-beauty",
        name: "پوست و زیبایی",
        icon: "sparkles",
        description: "پاکسازی، فیشیال، میکاپ و مراقبت پوست",
        accentFrom: "#FDE4EC",
        accentTo: "#C2185B",
        sortOrder: 2,
      },
      {
        slug: "nails",
        name: "ناخن",
        icon: "hand",
        description: "مانیکور، پدیکور، کاشت و ژلیش",
        accentFrom: "#FBD3E0",
        accentTo: "#B93A78",
        sortOrder: 3,
      },
      {
        slug: "lash-brow",
        name: "مژه و ابرو",
        icon: "eye",
        description: "اکستنشن مژه، لیفت و طراحی ابرو",
        accentFrom: "#F9D5E5",
        accentTo: "#984D6E",
        sortOrder: 4,
      },
      {
        slug: "beauty-clinic",
        name: "کلینیک زیبایی",
        icon: "syringe",
        description: "لیزر، تزریق، جوانسازی و درمان‌های پوستی",
        accentFrom: "#FCE1EA",
        accentTo: "#A32362",
        sortOrder: 5,
      },
      {
        slug: "hair-transplant",
        name: "کاشت مو",
        icon: "brush",
        description: "کاشت مو، ابرو و ترمیم مو",
        accentFrom: "#FBD9E4",
        accentTo: "#D63384",
        sortOrder: 6,
      },
      {
        slug: "spa-massage",
        name: "ماساژ و اسپا",
        icon: "waves",
        description: "ماساژ ریلکسی، سنگ داغ و اسپای بدن",
        accentFrom: "#F7DCE6",
        accentTo: "#8E4463",
        sortOrder: 7,
      },
    ])
    .returning();

  const cat = Object.fromEntries(insertedCategories.map((item) => [item.slug, item.id])) as Record<
    string,
    number
  >;

  /* -------------------------------- salons ------------------------------- */
  type SalonSeed = {
    slug: string;
    name: string;
    tagline: string;
    description: string;
    cover: string;
    gallery: string[];
    city: string;
    district: string;
    address: string;
    lat: number;
    lng: number;
    phone: string;
    instagram: string;
    amenities: string[];
    workingHours: WorkingHour[];
    featured: boolean;
    verified: boolean;
    depositPercent: number;
    pending?: boolean;
    services: { categorySlug: string; name: string; price: number; duration: number; description: string }[];
    staff: { name: string; specialty: string; avatar: string; years: number; rating: number; bio: string }[];
  };

  const salonSeeds: SalonSeed[] = [
    {
      slug: "salon-mahoor",
      name: "سالن زیبایی ماهور",
      tagline: "سالن تخصصی مو، پوست و ناخن در شمال تهران",
      description:
        "سالن زیبایی ماهور با بیش از ده سال سابقه، فضایی کاملاً بانوان و خصوصی برای خدمات تخصصی مو، پوست و ناخن فراهم کرده است. تمام مواد مصرفی دارای استاندارد بهداشتی و تیم متخصص ماهور به‌صورت دوره‌ای آموزش می‌بینند.",
      cover: IMAGES.mahoor,
      gallery: galleryOf("mahoor", [storyOf("mahoor"), IMAGES.promo]),
      city: "تهران",
      district: "خیابان اقدسیه",
      address: "تهران، خیابان اقدسیه، نبش کوچه گلستان، پلاک ۲۴، طبقه دوم",
      lat: 35.7996,
      lng: 51.4835,
      phone: "02122334455",
      instagram: "mahoor.beauty",
      amenities: ["پارکینگ اختصاصی", "محیط کاملاً بانوان", "پذیرایی", "استریل تجهیزات", "اتاق خصوصی"],
      workingHours: HOURS_STANDARD,
      featured: true,
      verified: true,
      depositPercent: 30,
      services: [
        { categorySlug: "hair", name: "کوتاهی و حالت‌دهی مو", price: 480000, duration: 60, description: "مشاوره فرم چهره و کوتاهی تخصصی" },
        { categorySlug: "hair", name: "رنگ و مش فویلی", price: 1850000, duration: 180, description: "رنگ حرفه‌ای با مواد بدون آمونیاک" },
        { categorySlug: "hair", name: "کراتین و احیای مو", price: 2400000, duration: 210, description: "صافی و درمان موهای آسیب‌دیده" },
        { categorySlug: "skin-beauty", name: "پاکسازی عمیق پوست", price: 950000, duration: 75, description: "پاکسازی، میکرودرم و ماسک آبرسان" },
        { categorySlug: "nails", name: "کاشت ناخن ژل", price: 1150000, duration: 120, description: "کاشت با ژل کره‌ای و طراحی دلخواه" },
        { categorySlug: "lash-brow", name: "لیفت و لمینت مژه", price: 720000, duration: 70, description: "فرم‌دهی ماندگار مژه‌ها" },
      ],
      staff: [
        { name: "مهسا رضایی", specialty: "متخصص رنگ و مش", avatar: IMAGES.staff1, years: 11, rating: 4.9, bio: "کالریست حرفه‌ای با مدرک بین‌المللی" },
        { name: "الهام کریمی", specialty: "متخصص پوست و فیشیال", avatar: IMAGES.staff2, years: 8, rating: 4.8, bio: "کارشناس مراقبت پوست" },
        { name: "نگار توکلی", specialty: "طراح و کاشت ناخن", avatar: IMAGES.staff3, years: 6, rating: 4.7, bio: "طراحی ناخن به سبک مینیمال" },
      ],
    },
    {
      slug: "clinic-avin",
      name: "کلینیک زیبایی آوین",
      tagline: "کلینیک تخصصی پوست، لیزر و تزریق زیر نظر پزشک",
      description:
        "کلینیک آوین با کادر پزشکی مجرب و دستگاه‌های روز دنیا، خدمات لیزر موهای زائد، جوانسازی و تزریق ژل و بوتاکس را در فضایی آرام و کاملاً بهداشتی ارائه می‌دهد.",
      cover: IMAGES.avin,
      gallery: galleryOf("avin", [storyOf("avin")]),
      city: "تهران",
      district: "سعادت‌آباد",
      address: "تهران، سعادت‌آباد، بلوار دریا، خیابان مطهری شمالی، ساختمان پزشکان آوین",
      lat: 35.7859,
      lng: 51.3702,
      phone: "02188776655",
      instagram: "avin.clinic",
      amenities: ["زیر نظر پزشک", "دستگاه‌های به‌روز", "مشاوره رایگان", "پارکینگ", "نوبت‌دهی آنلاین"],
      workingHours: HOURS_CLINIC,
      featured: true,
      verified: true,
      depositPercent: 40,
      services: [
        { categorySlug: "beauty-clinic", name: "لیزر موهای زائد (کل بدن)", price: 3200000, duration: 90, description: "لیزر دایود با خنک‌کننده" },
        { categorySlug: "beauty-clinic", name: "تزریق ژل لب", price: 4800000, duration: 45, description: "ژل اورجینال با تأییدیه سلامت" },
        { categorySlug: "beauty-clinic", name: "بوتاکس پیشانی و دور چشم", price: 3600000, duration: 40, description: "بوتاکس مسترد با اثر طبیعی" },
        { categorySlug: "skin-beauty", name: "هیدرافیشیال", price: 1650000, duration: 60, description: "پاکسازی و آبرسانی عمقی" },
        { categorySlug: "skin-beauty", name: "میکرونیدلینگ", price: 1900000, duration: 70, description: "درمان جای جوش و منافذ باز" },
      ],
      staff: [
        { name: "دکتر زهرا موسوی", specialty: "پزشک زیبایی", avatar: IMAGES.staff4, years: 12, rating: 4.9, bio: "متخصص تزریقات زیبایی" },
        { name: "سمیرا فتحی", specialty: "کارشناس لیزر", avatar: IMAGES.staff5, years: 7, rating: 4.7, bio: "اپراتور ارشد لیزر دایود" },
      ],
    },
    {
      slug: "nail-rose",
      name: "سالن تخصصی ناخن رز",
      tagline: "طراحی، کاشت و ترمیم ناخن با جدیدترین متدها",
      description:
        "استودیو ناخن رز فقط روی خدمات ناخن تمرکز دارد؛ از مانیکور کلاسیک تا کاشت و طراحی‌های هنری. تمام ابزارها پس از هر مراجعه استریل می‌شوند.",
      cover: IMAGES.rose,
      gallery: galleryOf("rose", [storyOf("rose")]),
      city: "تهران",
      district: "تجریش",
      address: "تهران، تجریش، خیابان دربند، کوچه یاس، پلاک ۹",
      lat: 35.8046,
      lng: 51.4256,
      phone: "02122115577",
      instagram: "rose.nailstudio",
      amenities: ["استریل کامل ابزار", "طراحی اختصاصی", "محیط بانوان", "موزیک آرام"],
      workingHours: HOURS_STANDARD,
      featured: true,
      verified: true,
      depositPercent: 25,
      services: [
        { categorySlug: "nails", name: "مانیکور و لاک ژل", price: 620000, duration: 75, description: "شامل کوتیکول و فرم‌دهی" },
        { categorySlug: "nails", name: "پدیکور اسپا", price: 780000, duration: 80, description: "همراه با ماساژ و اسکراب پا" },
        { categorySlug: "nails", name: "کاشت ناخن پودری", price: 1250000, duration: 130, description: "کاشت با پودر آکریلیک حرفه‌ای" },
        { categorySlug: "nails", name: "ترمیم ناخن", price: 540000, duration: 60, description: "ترمیم دوره‌ای کاشت قبلی" },
        { categorySlug: "lash-brow", name: "طراحی و رنگ ابرو", price: 450000, duration: 40, description: "فرم‌دهی متناسب با چهره" },
      ],
      staff: [
        { name: "نسترن پاکزاد", specialty: "متخصص کاشت ناخن", avatar: IMAGES.staff6, years: 9, rating: 4.9, bio: "برنده مسابقات طراحی ناخن" },
        { name: "ملیکا رستمی", specialty: "طراح ناخن", avatar: IMAGES.staff1, years: 5, rating: 4.6, bio: "طراحی‌های هنری و سه‌بعدی" },
      ],
    },
    {
      slug: "hair-nilo",
      name: "سالن تخصصی مو نیلو",
      tagline: "کالر استودیو تخصصی مو در زعفرانیه",
      description:
        "نیلو یک کالر استودیو تخصصی است؛ تمرکز ما روی سلامت مو در کنار زیبایی رنگ است. پیش از هر رنگ، تست سلامت تار مو انجام می‌شود.",
      cover: IMAGES.nilo,
      gallery: galleryOf("nilo", [storyOf("nilo")]),
      city: "تهران",
      district: "زعفرانیه",
      address: "تهران، زعفرانیه، خیابان آصف، پلاک ۵۶، واحد ۳",
      lat: 35.8102,
      lng: 51.4082,
      phone: "02122667788",
      instagram: "nilo.hairstudio",
      amenities: ["مواد بدون آمونیاک", "تست سلامت مو", "پارکینگ", "پذیرایی"],
      workingHours: HOURS_STANDARD,
      featured: true,
      verified: true,
      depositPercent: 30,
      services: [
        { categorySlug: "hair", name: "بالیاژ و آمبره", price: 2650000, duration: 240, description: "سایه‌روشن طبیعی متناسب با پوست" },
        { categorySlug: "hair", name: "رنگ ریشه", price: 890000, duration: 90, description: "پوشش ریشه با کیفیت سالنی" },
        { categorySlug: "hair", name: "پروتئین تراپی", price: 1950000, duration: 150, description: "بازسازی موهای رنگ‌شده" },
        { categorySlug: "hair", name: "شینیون و آرایش مو", price: 1400000, duration: 90, description: "برای مهمانی و مراسم" },
        { categorySlug: "skin-beauty", name: "میکاپ مجلسی", price: 1750000, duration: 90, description: "میکاپ ماندگار با متریال روز" },
      ],
      staff: [
        { name: "نیلوفر احمدی", specialty: "کالریست ارشد", avatar: IMAGES.staff2, years: 13, rating: 4.9, bio: "مدرس دوره‌های رنگ و بالیاژ" },
        { name: "سحر عبدی", specialty: "متخصص شینیون", avatar: IMAGES.staff3, years: 7, rating: 4.7, bio: "شینیون‌های کلاسیک و مدرن" },
      ],
    },
    {
      slug: "derma-clinic",
      name: "کلینیک پوست و لیزر درما",
      tagline: "درمان تخصصی پوست، جوانسازی و لیزر",
      description:
        "کلینیک درما با تمرکز بر سلامت پوست، خدمات درمانی و زیبایی را با پروتکل‌های علمی ارائه می‌کند. مشاوره پیش از هر درمان الزامی و رایگان است.",
      cover: IMAGES.derma,
      gallery: galleryOf("derma", [storyOf("derma")]),
      city: "تهران",
      district: "ولنجک",
      address: "تهران، ولنجک، بلوار دانشجو، ساختمان سلامت، طبقه ۴",
      lat: 35.8062,
      lng: 51.3987,
      phone: "02122998877",
      instagram: "derma.clinic",
      amenities: ["مشاوره رایگان", "پرونده درمانی", "دستگاه FDA", "پارکینگ"],
      workingHours: HOURS_CLINIC,
      featured: true,
      verified: true,
      depositPercent: 35,
      services: [
        { categorySlug: "beauty-clinic", name: "لیزر صورت", price: 890000, duration: 30, description: "لیزر کم‌درد نواحی صورت" },
        { categorySlug: "beauty-clinic", name: "مزوتراپی پوست", price: 2400000, duration: 60, description: "آبرسانی و شادابی عمقی" },
        { categorySlug: "beauty-clinic", name: "پلاسما جت", price: 3900000, duration: 75, description: "لیفت بدون جراحی پلک" },
        { categorySlug: "skin-beauty", name: "درمان جای جوش", price: 2100000, duration: 60, description: "پروتکل ترکیبی درمانی" },
        { categorySlug: "hair-transplant", name: "مزوتراپی مو", price: 1750000, duration: 50, description: "تقویت فولیکول و ضد ریزش" },
      ],
      staff: [
        { name: "دکتر پریسا صدر", specialty: "متخصص پوست", avatar: IMAGES.staff4, years: 15, rating: 4.8, bio: "بورد تخصصی پوست و مو" },
        { name: "هانیه رحیمی", specialty: "کارشناس لیزر و مزو", avatar: IMAGES.staff5, years: 6, rating: 4.6, bio: "اپراتور دستگاه‌های پیشرفته" },
      ],
    },
    {
      slug: "aramesh-spa",
      name: "اسپا و ماساژ آرامش",
      tagline: "ماساژ تخصصی و اسپای بدن ویژه بانوان",
      description:
        "مرکز آرامش با اتاق‌های خصوصی، ماساژورهای حرفه‌ای و روغن‌های گیاهی، تجربه‌ای متفاوت از آرامش را برای بانوان فراهم کرده است.",
      cover: IMAGES.spa,
      gallery: galleryOf("spa", [storyOf("spa")]),
      city: "تهران",
      district: "پاسداران",
      address: "تهران، پاسداران، خیابان بوستان دوم، پلاک ۱۲",
      lat: 35.7743,
      lng: 51.4638,
      phone: "02122443311",
      instagram: "aramesh.spa",
      amenities: ["اتاق خصوصی", "روغن گیاهی", "سونا و جکوزی", "محیط بانوان"],
      workingHours: HOURS_STANDARD,
      featured: true,
      verified: false,
      depositPercent: 20,
      services: [
        { categorySlug: "spa-massage", name: "ماساژ ریلکسی سوئدی", price: 1250000, duration: 60, description: "کاهش استرس و خستگی" },
        { categorySlug: "spa-massage", name: "ماساژ سنگ داغ", price: 1650000, duration: 75, description: "با سنگ‌های بازالت گرم" },
        { categorySlug: "spa-massage", name: "اسکراب و ماسک بدن", price: 1450000, duration: 70, description: "لایه‌برداری و آبرسانی بدن" },
        { categorySlug: "skin-beauty", name: "فیشیال آرامش", price: 980000, duration: 55, description: "فیشیال گیاهی ضد استرس" },
      ],
      staff: [
        { name: "شقایق مرادی", specialty: "ماساژور حرفه‌ای", avatar: IMAGES.staff6, years: 10, rating: 4.8, bio: "دارای مدرک ماساژ سوئدی" },
        { name: "الناز بیات", specialty: "کارشناس اسپا", avatar: IMAGES.staff1, years: 5, rating: 4.5, bio: "متخصص مراقبت بدن" },
      ],
    },
    {
      slug: "parnian-beauty",
      name: "سالن زیبایی پرنیان",
      tagline: "خدمات کامل زیبایی با قیمت مناسب در کرج",
      description:
        "سالن پرنیان با تیمی جوان و خلاق، خدمات مو، پوست، ناخن و میکاپ را با قیمت‌های منصفانه در عظیمیه کرج ارائه می‌کند.",
      cover: IMAGES.mahoor,
      gallery: galleryOf("mahoor", ["/images/salons/rose-soft.jpg"]),
      city: "کرج",
      district: "عظیمیه",
      address: "کرج، عظیمیه، میدان استاندارد، خیابان گلستانک، پلاک ۳",
      lat: 35.8355,
      lng: 50.9754,
      phone: "02632512233",
      instagram: "parnian.salon",
      amenities: ["قیمت مناسب", "محیط بانوان", "نوبت‌دهی آنلاین", "پذیرایی"],
      workingHours: HOURS_STANDARD,
      featured: true,
      verified: false,
      depositPercent: 20,
      services: [
        { categorySlug: "hair", name: "کوتاهی مو", price: 320000, duration: 45, description: "کوتاهی با مدل دلخواه" },
        { categorySlug: "hair", name: "رنگ مو کامل", price: 1250000, duration: 150, description: "رنگ سرتاسری با کیفیت" },
        { categorySlug: "nails", name: "ژلیش", price: 480000, duration: 60, description: "لاک ژل با ماندگاری بالا" },
        { categorySlug: "lash-brow", name: "اکستنشن مژه کلاسیک", price: 890000, duration: 110, description: "مژه مو به مو" },
        { categorySlug: "skin-beauty", name: "پاکسازی صورت", price: 620000, duration: 60, description: "پاکسازی ساده و آبرسانی" },
      ],
      staff: [
        { name: "پرنیان اکبری", specialty: "متخصص مو", avatar: IMAGES.staff2, years: 8, rating: 4.6, bio: "مدرس آموزشگاه زیبایی" },
        { name: "روژینا کاظمی", specialty: "متخصص مژه", avatar: IMAGES.staff3, years: 4, rating: 4.5, bio: "اکستنشن‌های طبیعی" },
      ],
    },
    {
      slug: "shahrzad-bridal",
      name: "سالن عروس شهرزاد",
      tagline: "میکاپ و شینیون تخصصی عروس در اصفهان",
      description:
        "سالن عروس شهرزاد با بیش از ۱۵ سال تجربه در آرایش عروس، پکیج‌های کامل عروس شامل میکاپ، شینیون، ناخن و مراقبت پوست را ارائه می‌دهد.",
      cover: IMAGES.avin,
      gallery: galleryOf("avin", ["/images/salons/rose-warm.jpg"]),
      city: "اصفهان",
      district: "چهارباغ بالا",
      address: "اصفهان، چهارباغ بالا، مجتمع پارک، طبقه سوم، واحد ۳۰۵",
      lat: 32.6255,
      lng: 51.6656,
      phone: "03136612233",
      instagram: "shahrzad.bridal",
      amenities: ["پکیج عروس", "اتاق خصوصی عروس", "عکاسی", "مشاوره رایگان"],
      workingHours: HOURS_STANDARD,
      featured: true,
      verified: true,
      depositPercent: 50,
      services: [
        { categorySlug: "skin-beauty", name: "پکیج کامل عروس", price: 12500000, duration: 300, description: "میکاپ، شینیون، ناخن و پاکسازی" },
        { categorySlug: "skin-beauty", name: "میکاپ نامزدی", price: 3800000, duration: 120, description: "آرایش ملایم و ماندگار" },
        { categorySlug: "hair", name: "شینیون عروس", price: 2900000, duration: 120, description: "شینیون با تاج و تور" },
        { categorySlug: "lash-brow", name: "اکستنشن مژه حجمی", price: 1250000, duration: 120, description: "مژه‌های پرحجم مخصوص عروس" },
      ],
      staff: [
        { name: "شهرزاد امینی", specialty: "میکاپ آرتیست عروس", avatar: IMAGES.staff4, years: 16, rating: 4.9, bio: "میکاپ آرتیست بین‌المللی" },
        { name: "یاسمن حیدری", specialty: "متخصص شینیون", avatar: IMAGES.staff5, years: 9, rating: 4.8, bio: "شینیون‌های اروپایی" },
        { name: "مینا سلیمی", specialty: "متخصص ناخن عروس", avatar: IMAGES.staff6, years: 6, rating: 4.6, bio: "طراحی ناخن عروس" },
      ],
    },
    {
      slug: "rooyesh-hair",
      name: "مرکز کاشت مو رویش",
      tagline: "کاشت مو و ابرو با متد SUT و FIT در مشهد",
      description:
        "مرکز رویش با تیم پزشکی مجرب، کاشت مو و ابرو را با جدیدترین متدها و بدون درد انجام می‌دهد. پیگیری نتیجه تا یک سال پس از کاشت انجام می‌شود.",
      cover: IMAGES.nilo,
      gallery: galleryOf("nilo", ["/images/salons/derma-detail.jpg"]),
      city: "مشهد",
      district: "احمدآباد",
      address: "مشهد، خیابان احمدآباد، نبش پاستور، ساختمان سینا، طبقه ۲",
      lat: 36.2972,
      lng: 59.5891,
      phone: "05138412233",
      instagram: "rooyesh.hair",
      amenities: ["مشاوره رایگان", "پیگیری یک‌ساله", "تیم پزشکی", "اتاق عمل استاندارد"],
      workingHours: HOURS_CLINIC,
      featured: false,
      verified: true,
      depositPercent: 40,
      services: [
        { categorySlug: "hair-transplant", name: "کاشت مو متد SUT", price: 38000000, duration: 360, description: "کاشت با بیشترین تراکم" },
        { categorySlug: "hair-transplant", name: "کاشت ابرو", price: 18000000, duration: 240, description: "طراحی و کاشت طبیعی ابرو" },
        { categorySlug: "hair-transplant", name: "پی آر پی مو", price: 2600000, duration: 60, description: "تقویت مو با پلاسمای خودی" },
        { categorySlug: "hair", name: "درمان ریزش مو", price: 1500000, duration: 45, description: "پروتکل دارویی و مراقبتی" },
      ],
      staff: [
        { name: "دکتر سمانه راد", specialty: "پزشک کاشت مو", avatar: IMAGES.staff1, years: 14, rating: 4.8, bio: "متخصص کاشت مو" },
        { name: "فرزانه نیک‌پور", specialty: "کارشناس ترمیم مو", avatar: IMAGES.staff2, years: 7, rating: 4.5, bio: "مشاور درمان ریزش" },
      ],
    },
    {
      slug: "zibatime-flagship",
      name: "سالن پرچم‌دار زیبا تایم",
      tagline: "سالن نمونه برای بررسی جریان تأیید مدیریت",
      description:
        "این سالن در وضعیت «در انتظار تأیید» قرار دارد تا جریان تأیید/رد کسب‌وکار در پنل مدیریت از روز اول قابل تست باشد.",
      cover: IMAGES.avin,
      gallery: galleryOf("avin"),
      city: "تهران",
      district: "ونک",
      address: "تهران، ونک، خیابان ملاصدرا، پلاک ۸۰",
      lat: 35.7561,
      lng: 51.4103,
      phone: "02188112233",
      instagram: "zibatime.flagship",
      amenities: ["پارکینگ", "محیط بانوان", "مشاوره رایگان"],
      workingHours: HOURS_STANDARD,
      featured: false,
      verified: false,
      /** deliberately pending so the admin approval flow is testable from day one */
      pending: true,
      depositPercent: 30,
      services: [
        { categorySlug: "hair", name: "مشاوره و کوتاهی", price: 550000, duration: 60, description: "نوبت آزمایشی برای سالن در انتظار تأیید" },
      ],
      staff: [
        { name: "شیوا کیانی", specialty: "استایلیست", avatar: IMAGES.staff5, years: 6, rating: 4.5, bio: "متخصص کوتاهی" },
      ],
    },
    {
      slug: "setare-studio",
      name: "استودیو زیبایی سِتاره",
      tagline: "استودیو مدرن مو و میکاپ در شیراز",
      description:
        "استودیو ستاره فضایی مینیمال و مدرن برای خدمات مو، میکاپ و ناخن در معالی‌آباد شیراز است. تمام نوبت‌ها به‌صورت آنلاین و بدون معطلی رزرو می‌شوند.",
      cover: IMAGES.rose,
      gallery: galleryOf("rose", ["/images/salons/spa-soft.jpg"]),
      city: "شیراز",
      district: "معالی‌آباد",
      address: "شیراز، بلوار معالی‌آباد، نبش خیابان دوستان، مجتمع ستاره، واحد ۷",
      lat: 29.6299,
      lng: 52.5075,
      phone: "07136251144",
      instagram: "setare.studio",
      amenities: ["رزرو آنلاین", "فضای مینیمال", "قهوه و پذیرایی", "محیط بانوان"],
      workingHours: HOURS_STANDARD,
      featured: false,
      verified: false,
      depositPercent: 25,
      services: [
        { categorySlug: "hair", name: "کوتاهی و براشینگ", price: 420000, duration: 60, description: "کوتاهی مدرن با براشینگ" },
        { categorySlug: "skin-beauty", name: "میکاپ روزانه", price: 1150000, duration: 70, description: "آرایش ملایم و طبیعی" },
        { categorySlug: "nails", name: "مانیکور ساده", price: 380000, duration: 45, description: "مانیکور و لاک معمولی" },
        { categorySlug: "lash-brow", name: "لیفت ابرو", price: 560000, duration: 45, description: "فرم‌دهی و لمینت ابرو" },
      ],
      staff: [
        { name: "ستاره فرهادی", specialty: "استایلیست مو", avatar: IMAGES.staff3, years: 9, rating: 4.7, bio: "استایلیست و مدرس" },
        { name: "کیمیا زارع", specialty: "میکاپ آرتیست", avatar: IMAGES.staff4, years: 5, rating: 4.6, bio: "آرایش طبیعی و روزانه" },
      ],
    },
  ];

  const reviewTexts = [
    "برخورد پرسنل خیلی خوب بود و دقیقاً همون چیزی شد که می‌خواستم. حتماً دوباره میام.",
    "محیط تمیز و آروم، رعایت بهداشت عالی بود. از نتیجه کار کاملاً راضی‌ام.",
    "قیمت‌ها منصفانه است و کیفیت کار واقعاً بالاست. رزرو آنلاین هم خیلی راحت بود.",
    "سر ساعت نوبت پذیرش شدم و معطل نشدم. کیفیت خدمات در حد انتظارم بود.",
    "کار خیلی تمیز انجام شد، فقط کمی طول کشید. در کل تجربه خوبی بود.",
    "بهترین سالنی که تا حالا رفتم؛ مشاوره قبل از کار خیلی کمک‌کننده بود.",
    "نتیجه کار طبیعی و دلخواه بود. پیشنهاد می‌کنم حتماً امتحان کنید.",
  ];

  let storyRows: (typeof stories.$inferInsert)[] = [];

  for (const [index, seed] of salonSeeds.entries()) {
    const owner = owners[index % owners.length];

    const [salon] = await db
      .insert(salons)
      .values({
        ownerId: owner.id,
        slug: seed.slug,
        name: seed.name,
        tagline: seed.tagline,
        description: seed.description,
        coverImage: seed.cover,
        logoImage: seed.gallery[0],
        gallery: seed.gallery,
        amenities: seed.amenities,
        workingHours: seed.workingHours,
        city: seed.city,
        district: seed.district,
        address: seed.address,
        latitude: seed.lat,
        longitude: seed.lng,
        phone: seed.phone,
        instagram: seed.instagram,
        isFeatured: seed.featured,
        isVerified: seed.verified,
        status: seed.pending ? "pending" : "active",
        depositPercent: seed.depositPercent,
        rating: 0,
        reviewCount: 0,
      })
      .returning();

    await db.insert(services).values(
      seed.services.map((service, order) => ({
        salonId: salon.id,
        categoryId: cat[service.categorySlug],
        name: service.name,
        description: service.description,
        price: service.price,
        durationMinutes: service.duration,
        sortOrder: order,
      })),
    );

    const insertedStaff = await db
      .insert(staff)
      .values(
        seed.staff.map((member) => ({
          salonId: salon.id,
          name: member.name,
          specialty: member.specialty,
          avatarUrl: member.avatar,
          bio: member.bio,
          experienceYears: member.years,
          rating: member.rating,
        })),
      )
      .returning();

    // 5 or 6 reviews per salon, spread over the last months
    const reviewCount = 5 + (index % 2);
    const ratings: number[] = [];
    const reviewValues = Array.from({ length: reviewCount }).map((_, reviewIndex) => {
      const rating = reviewIndex % 5 === 0 ? 4 : 5;
      ratings.push(rating);
      return {
        salonId: salon.id,
        userId: customers[(index + reviewIndex) % customers.length].id,
        staffId: insertedStaff[reviewIndex % insertedStaff.length].id,
        rating,
        comment: reviewTexts[(index + reviewIndex) % reviewTexts.length],
        createdAt: new Date(Date.now() - hours(24 * (reviewIndex * 6 + index + 2))),
      };
    });
    await db.insert(reviews).values(reviewValues);

    const average = ratings.reduce((sum, value) => sum + value, 0) / ratings.length;
    await db
      .update(salons)
      .set({ rating: Math.round(average * 10) / 10, reviewCount: ratings.length })
      .where(sql`${salons.id} = ${salon.id}`);

    /* ------------------------------ stories ----------------------------- */
    if (index < 6) {
      const storyBases = ["mahoor", "avin", "rose", "nilo", "derma", "spa"];
      storyRows.push({
        salonId: salon.id,
        mediaUrl: index % 2 === 0 ? IMAGES.promo : storyOf(storyBases[index % storyBases.length]),
        mediaType: "image",
        caption: `${seed.name}: ${seed.services[0].name} این هفته با ۲۰٪ تخفیف ویژه`,
        category: "discount",
        ctaLabel: "مشاهده خدمات",
        ctaHref: `/${seed.slug}#services`,
        createdAt: new Date(Date.now() - hours(3 + index)),
        expiresAt: new Date(Date.now() + hours(21 - index)),
      });
      storyRows.push({
        salonId: salon.id,
        mediaUrl: seed.gallery[1] ?? seed.cover,
        mediaType: "image",
        caption: `نمونه‌کار جدید تیم ${seed.name}`,
        category: "portfolio",
        ctaLabel: "دیدن گالری",
        ctaHref: `/${seed.slug}#gallery`,
        createdAt: new Date(Date.now() - hours(2 + index)),
        expiresAt: new Date(Date.now() + hours(20 - index)),
      });
      if (index % 2 === 0) {
        storyRows.push({
          salonId: salon.id,
          mediaUrl: seed.cover,
          mediaType: "image",
          caption: `خدمت جدید: ${seed.services[seed.services.length - 1].name} به لیست خدمات اضافه شد`,
          category: "new_service",
          ctaLabel: "رزرو نوبت",
          ctaHref: `/${seed.slug}`,
          createdAt: new Date(Date.now() - hours(1)),
          expiresAt: new Date(Date.now() + hours(22)),
        });
      }
    }

    // expired stories (kept in DB to prove the expiry logic is real)
    if (index % 3 === 0) {
      storyRows.push({
        salonId: salon.id,
        mediaUrl: seed.cover,
        mediaType: "image",
        caption: `اطلاعیه هفته گذشته ${seed.name} — این استوری منقضی شده است`,
        category: "announcement",
        createdAt: new Date(Date.now() - hours(50)),
        expiresAt: new Date(Date.now() - hours(26)),
      });
    }
  }

  await db.insert(stories).values(storyRows);
  storyRows = [];

  /* ----------------------- phase 2: bookings & co. ---------------------- */
  const demoCustomer = customers[0]; // سارا محمدی — 09122220001
  const secondCustomer = customers[1];

  const allSalons = await db.select().from(salons).orderBy(salons.id);
  const allServices = await db.select().from(services).orderBy(services.id);
  const allStaff = await db.select().from(staff).orderBy(staff.id);

  const atHour = (dayOffset: number, hour: number) => {
    const date = new Date();
    date.setDate(date.getDate() + dayOffset);
    date.setHours(hour, 0, 0, 0);
    return date;
  };

  type BookingSeed = {
    salonIndex: number;
    dayOffset: number;
    hour: number;
    status: "pending" | "confirmed" | "completed" | "cancelled";
    paymentStatus: "unpaid" | "deposit_paid" | "paid" | "refunded";
    customerId: number;
  };

  const bookingSeeds: BookingSeed[] = [
    { salonIndex: 0, dayOffset: 1, hour: 12, status: "confirmed", paymentStatus: "deposit_paid", customerId: demoCustomer.id },
    { salonIndex: 0, dayOffset: 1, hour: 16, status: "pending", paymentStatus: "unpaid", customerId: secondCustomer.id },
    { salonIndex: 1, dayOffset: 2, hour: 11, status: "confirmed", paymentStatus: "deposit_paid", customerId: demoCustomer.id },
    { salonIndex: 2, dayOffset: 3, hour: 15, status: "cancelled", paymentStatus: "refunded", customerId: demoCustomer.id },
    { salonIndex: 3, dayOffset: -6, hour: 13, status: "completed", paymentStatus: "paid", customerId: demoCustomer.id },
    { salonIndex: 4, dayOffset: -3, hour: 17, status: "completed", paymentStatus: "paid", customerId: secondCustomer.id },
  ];

  const appointmentRows: (typeof appointments.$inferInsert)[] = [];
  const paymentRows: (typeof payments.$inferInsert)[] = [];

  for (const [bookingIndex, booking] of bookingSeeds.entries()) {
    const salon = allSalons[booking.salonIndex];
    if (!salon) continue;
    const salonServices = allServices.filter((service) => service.salonId === salon.id);
    const salonStaff = allStaff.filter((member) => member.salonId === salon.id);
    if (salonServices.length === 0 || salonStaff.length === 0) continue;

    const service = salonServices[bookingIndex % salonServices.length];
    const member = salonStaff[bookingIndex % salonStaff.length];
    const startsAt = atHour(booking.dayOffset, booking.hour);
    const endsAt = new Date(startsAt.getTime() + service.durationMinutes * 60_000);
    const depositAmount = Math.round((service.price * salon.depositPercent) / 100);

    appointmentRows.push({
      salonId: salon.id,
      serviceId: service.id,
      staffId: member.id,
      customerId: booking.customerId,
      startsAt,
      endsAt,
      status: booking.status,
      paymentStatus: booking.paymentStatus,
      totalPrice: service.price,
      depositAmount,
      checkinCode: `BT${String(1000 + bookingIndex)}`,
      holdExpiresAt:
        booking.status === "pending" ? new Date(Date.now() + 9 * 60_000) : null,
      cancelledAt: booking.status === "cancelled" ? new Date() : null,
    });
  }

  const insertedAppointments = await db.insert(appointments).values(appointmentRows).returning();

  for (const appointment of insertedAppointments) {
    if (appointment.paymentStatus === "unpaid") continue;
    paymentRows.push({
      appointmentId: appointment.id,
      userId: appointment.customerId,
      amount:
        appointment.paymentStatus === "refunded"
          ? -appointment.depositAmount
          : appointment.paymentStatus === "paid"
            ? appointment.totalPrice
            : appointment.depositAmount,
      gateway: "zarinpal",
      refId: `SEED-${appointment.id}`,
      status: appointment.paymentStatus,
    });
  }
  if (paymentRows.length > 0) await db.insert(payments).values(paymentRows);

  await db.insert(favorites).values([
    { userId: demoCustomer.id, salonId: allSalons[0].id },
    { userId: demoCustomer.id, salonId: allSalons[3].id },
    { userId: secondCustomer.id, salonId: allSalons[1].id },
  ]);

  await db.insert(newsletterSubscribers).values([
    { email: "sara@example.com" },
    { email: "fateme@example.com" },
  ]);

  /* --------------------- phase 3: wallet, coupons, follows -------------------- */
  const feePercent = Number(process.env.PLATFORM_FEE_PERCENT ?? 10);
  const earningRows = insertedAppointments
    .filter((appointment) => appointment.status === "completed")
    .map((appointment) => {
      const gross = appointment.totalPrice - appointment.discountAmount;
      const fee = Math.round((gross * feePercent) / 100);
      return {
        salonId: appointment.salonId,
        appointmentId: appointment.id,
        type: "earning" as const,
        amount: gross - fee,
        grossAmount: gross,
        platformFee: fee,
        status: "settled" as const,
        description: "درآمد نوبت انجام‌شده (داده نمونه)",
        createdAt: appointment.startsAt,
      };
    });
  if (earningRows.length > 0) await db.insert(walletTransactions).values(earningRows);

  // historical completed bookings so the wallet/dashboard chart has data
  const historyRows: (typeof appointments.$inferInsert)[] = [];
  for (let dayOffset = 25; dayOffset >= 8; dayOffset -= 3) {
    const salon = allSalons[0];
    const salonServices = allServices.filter((service) => service.salonId === salon.id);
    const salonStaff = allStaff.filter((member) => member.salonId === salon.id);
    const service = salonServices[dayOffset % salonServices.length];
    const member = salonStaff[dayOffset % salonStaff.length];
    const startsAt = atHour(-dayOffset, 11 + (dayOffset % 4));
    historyRows.push({
      salonId: salon.id,
      serviceId: service.id,
      staffId: member.id,
      customerId: customers[dayOffset % customers.length].id,
      startsAt,
      endsAt: new Date(startsAt.getTime() + service.durationMinutes * 60_000),
      status: "completed",
      paymentStatus: "paid",
      totalPrice: service.price,
      depositAmount: Math.round((service.price * salon.depositPercent) / 100),
      checkinCode: `BT${2000 + dayOffset}`,
      completedAt: startsAt,
    });
  }
  const insertedHistory = await db.insert(appointments).values(historyRows).returning();
  await db.insert(walletTransactions).values(
    insertedHistory.map((appointment) => {
      const gross = appointment.totalPrice;
      const fee = Math.round((gross * feePercent) / 100);
      return {
        salonId: appointment.salonId,
        appointmentId: appointment.id,
        type: "earning" as const,
        amount: gross - fee,
        grossAmount: gross,
        platformFee: fee,
        status: "settled" as const,
        description: "درآمد نوبت انجام‌شده",
        createdAt: appointment.startsAt,
      };
    }),
  );

  await db.insert(coupons).values([
    { code: "WELCOME10", salonId: null, type: "percent", value: 10, maxDiscount: 200000, perUserLimit: 1, expiresAt: new Date(Date.now() + hours(24 * 90)) },
    { code: "MAHOOR20", salonId: allSalons[0].id, type: "percent", value: 20, maxDiscount: 400000, usageLimit: 50, expiresAt: new Date(Date.now() + hours(24 * 30)) },
    { code: "SPA150", salonId: allSalons[5]?.id ?? null, type: "amount", value: 150000, minOrder: 1000000, usageLimit: 20 },
    { code: "EXPIRED5", salonId: null, type: "percent", value: 5, expiresAt: new Date(Date.now() - hours(48)) },
  ]);

  await db.insert(follows).values([
    { userId: demoCustomer.id, salonId: allSalons[1].id },
    { userId: demoCustomer.id, salonId: allSalons[3].id },
    { userId: secondCustomer.id, salonId: allSalons[0].id },
  ]);

  await db.insert(notifications).values([
    {
      userId: demoCustomer.id,
      type: "booking_confirmed",
      title: "رزرو شما تأیید شد ✅",
      body: `${allSalons[0].name} — بیعانه پرداخت شد.`,
      href: `/booking/${insertedAppointments[0]?.id ?? 1}/confirmation`,
    },
    {
      userId: demoCustomer.id,
      type: "booking_reminder",
      title: "یادآوری نوبت فردا",
      body: "۲ ساعت قبل از نوبت در سالن حاضر باشید.",
      href: "/account",
      isRead: true,
    },
    {
      userId: demoCustomer.id,
      type: "system",
      title: "به زیبا تایم خوش آمدید 🌸",
      body: "با شماره ۰۹۱۲۲۲۲۰۰۰۱ وارد شوید و نوبت‌های نمونه را ببینید.",
      href: "/account",
    },
  ]);

  /* ----------------- phase 4: support tickets & audit log ---------------- */
  const insertedAllSalons = await db.select().from(salons).orderBy(salons.id);
  const admin = insertedUsers.find((user) => user.role === "admin");

  const insertedTickets = await db
    .insert(supportTickets)
    .values([
      { userId: demoCustomer.id, salonId: insertedAllSalons[0].id, subject: "payment", title: "پرداخت بیعانه ناموفق بود" },
      { userId: owners[0].id, salonId: insertedAllSalons[0].id, subject: "business", title: "درخواست تأیید سریع‌تر سالن" },
      { userId: customers[2].id, subject: "other", title: "پیشنهاد افزودن دسته خدمات جدید" },
    ])
    .returning();

  await db.insert(supportMessages).values([
    { ticketId: insertedTickets[0].id, senderId: demoCustomer.id, body: "پرداخت بیعانه انجام شد ولی رزرو تأیید نشد. لطفاً بررسی کنید.", isAdmin: false },
    { ticketId: insertedTickets[0].id, senderId: admin?.id ?? null, isAdmin: true, body: "سلام، درخواست شما بررسی شد و رزرو شما تأیید است. کد پیگیری پرداخت برای شما پیامک شده است." },
    { ticketId: insertedTickets[1].id, senderId: owners[0].id, body: "مدارک سالن ارسال شد. امکان تأیید سریع‌تر وجود دارد؟", isAdmin: false },
    { ticketId: insertedTickets[2].id, senderId: customers[2].id, body: "دسته خدمات «آرایش داماد» هم اضافه شود.", isAdmin: false },
  ]);

  await db.insert(auditLogs).values([
    { actorId: admin?.id ?? null, actorName: "مدیر زیبا تایم", action: "salon_status_change", entityType: "salon", entityId: String(insertedAllSalons[0]?.id ?? 1), before: { status: "pending" }, after: { status: "active" } },
    { actorId: admin?.id ?? null, actorName: "مدیر زیبا تایم", action: "withdrawal_decision", entityType: "withdrawal_request", entityId: "1", before: { status: "pending" }, after: { status: "paid" } },
  ]);

  const [{ count: salonCount }] = await db
    .select({ count: sql<number>`count(*)::int` })
    .from(salons);
  const [{ count: storyCount }] = await db
    .select({ count: sql<number>`count(*)::int` })
    .from(stories);

  const [{ count: appointmentCount }] = await db
    .select({ count: sql<number>`count(*)::int` })
    .from(appointments);

  console.log(
    `✅ Seed done: ${salonCount} salons, ${storyCount} stories, ${appointmentCount} appointments.`,
  );
  console.log("👤 Demo customer login: 09122220001 — business owner login: 09121110001 (OTP printed in the server console)");
  console.log("🎟  Coupons: WELCOME10 (سراسری) · MAHOOR20 (سالن ماهور) · SPA150 (اسپا آرامش)");
  console.log("🛡  Admin login: 09120000000 → /admin");
}

main()
  .catch((error) => {
    console.error("❌ Seed failed", error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await pool.end();
  });
