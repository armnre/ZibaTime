import {
  boolean,
  doublePrecision,
  index,
  integer,
  jsonb,
  pgEnum,
  pgTable,
  serial,
  text,
  timestamp,
  uniqueIndex,
  varchar,
} from "drizzle-orm/pg-core";

/* -------------------------------------------------------------------------- */
/*                                    Enums                                   */
/* -------------------------------------------------------------------------- */

export const userRoleEnum = pgEnum("user_role", ["customer", "business", "admin"]);
export const salonStatusEnum = pgEnum("salon_status", ["pending", "active", "suspended"]);
export const storyCategoryEnum = pgEnum("story_category", [
  "discount",
  "new_service",
  "portfolio",
  "announcement",
]);
export const storyMediaEnum = pgEnum("story_media_type", ["image", "video"]);
export const appointmentStatusEnum = pgEnum("appointment_status", [
  "pending",
  "confirmed",
  "checked_in",
  "completed",
  "cancelled",
  "no_show",
]);
export const paymentStatusEnum = pgEnum("payment_status", [
  "unpaid",
  "deposit_paid",
  "paid",
  "refunded",
  "failed",
]);

export const notificationTypeEnum = pgEnum("notification_type", [
  "booking_created",
  "booking_confirmed",
  "booking_cancelled",
  "booking_reminder",
  "booking_checked_in",
  "booking_completed",
  "payment_failed",
  "review_received",
  "story_published",
  "withdrawal",
  "system",
]);

export const walletTxTypeEnum = pgEnum("wallet_tx_type", ["earning", "withdrawal_request", "payout", "adjustment"]);
export const walletTxStatusEnum = pgEnum("wallet_tx_status", ["pending", "settled", "rejected"]);
export const withdrawalStatusEnum = pgEnum("withdrawal_status", ["pending", "approved", "rejected", "paid"]);
export const couponTypeEnum = pgEnum("coupon_type", ["percent", "amount"]);
export const ticketStatusEnum = pgEnum("ticket_status", ["open", "in_progress", "resolved", "closed"]);
export const ticketSubjectEnum = pgEnum("ticket_subject", [
  "booking",
  "payment",
  "cancel",
  "business",
  "report",
  "other",
]);

/* -------------------------------------------------------------------------- */
/*                                    Users                                   */
/* -------------------------------------------------------------------------- */

export const users = pgTable(
  "users",
  {
    id: serial("id").primaryKey(),
    fullName: varchar("full_name", { length: 120 }).notNull(),
    phone: varchar("phone", { length: 20 }).notNull(),
    email: varchar("email", { length: 160 }),
    passwordHash: text("password_hash"),
    role: userRoleEnum("role").notNull().default("customer"),
    avatarUrl: text("avatar_url"),
    isActive: boolean("is_active").notNull().default(true),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [uniqueIndex("users_phone_unique").on(table.phone)],
);

/* -------------------------------------------------------------------------- */
/*                             Service categories                             */
/* -------------------------------------------------------------------------- */

export const categories = pgTable(
  "categories",
  {
    id: serial("id").primaryKey(),
    slug: varchar("slug", { length: 80 }).notNull(),
    name: varchar("name", { length: 80 }).notNull(),
    description: text("description"),
    /** lucide-react icon key rendered by the design system */
    icon: varchar("icon", { length: 40 }).notNull().default("sparkles"),
    accentFrom: varchar("accent_from", { length: 9 }).notNull().default("#FBC8D8"),
    accentTo: varchar("accent_to", { length: 9 }).notNull().default("#D63384"),
    sortOrder: integer("sort_order").notNull().default(0),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [uniqueIndex("categories_slug_unique").on(table.slug)],
);

/* -------------------------------------------------------------------------- */
/*                                   Salons                                   */
/* -------------------------------------------------------------------------- */

export type WorkingHour = {
  day: string;
  open: string | null;
  close: string | null;
  closed: boolean;
};

export const salons = pgTable(
  "salons",
  {
    id: serial("id").primaryKey(),
    ownerId: integer("owner_id").references(() => users.id, { onDelete: "set null" }),
    slug: varchar("slug", { length: 120 }).notNull(),
    name: varchar("name", { length: 160 }).notNull(),
    tagline: varchar("tagline", { length: 220 }),
    description: text("description"),
    coverImage: text("cover_image").notNull(),
    logoImage: text("logo_image"),
    gallery: jsonb("gallery").$type<string[]>().notNull().default([]),
    amenities: jsonb("amenities").$type<string[]>().notNull().default([]),
    workingHours: jsonb("working_hours").$type<WorkingHour[]>().notNull().default([]),
    city: varchar("city", { length: 60 }).notNull(),
    district: varchar("district", { length: 80 }).notNull(),
    address: text("address").notNull(),
    latitude: doublePrecision("latitude"),
    longitude: doublePrecision("longitude"),
    phone: varchar("phone", { length: 20 }),
    instagram: varchar("instagram", { length: 80 }),
    rating: doublePrecision("rating").notNull().default(0),
    reviewCount: integer("review_count").notNull().default(0),
    isFeatured: boolean("is_featured").notNull().default(false),
    isVerified: boolean("is_verified").notNull().default(false),
    /** ready for the phase-2 booking flow */
    depositPercent: integer("deposit_percent").notNull().default(0),
    status: salonStatusEnum("status").notNull().default("active"),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [
    uniqueIndex("salons_slug_unique").on(table.slug),
    index("salons_city_idx").on(table.city),
  ],
);

/* -------------------------------------------------------------------------- */
/*                                  Services                                  */
/* -------------------------------------------------------------------------- */

export const services = pgTable(
  "services",
  {
    id: serial("id").primaryKey(),
    salonId: integer("salon_id")
      .notNull()
      .references(() => salons.id, { onDelete: "cascade" }),
    categoryId: integer("category_id").references(() => categories.id, { onDelete: "set null" }),
    name: varchar("name", { length: 160 }).notNull(),
    description: text("description"),
    /** price in Toman */
    price: integer("price").notNull(),
    durationMinutes: integer("duration_minutes").notNull().default(60),
    isActive: boolean("is_active").notNull().default(true),
    sortOrder: integer("sort_order").notNull().default(0),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [index("services_salon_idx").on(table.salonId)],
);

/* -------------------------------------------------------------------------- */
/*                                    Staff                                   */
/* -------------------------------------------------------------------------- */

export const staff = pgTable(
  "staff",
  {
    id: serial("id").primaryKey(),
    salonId: integer("salon_id")
      .notNull()
      .references(() => salons.id, { onDelete: "cascade" }),
    userId: integer("user_id").references(() => users.id, { onDelete: "set null" }),
    name: varchar("name", { length: 120 }).notNull(),
    specialty: varchar("specialty", { length: 120 }).notNull(),
    avatarUrl: text("avatar_url"),
    bio: text("bio"),
    experienceYears: integer("experience_years").notNull().default(1),
    rating: doublePrecision("rating").notNull().default(0),
    /** optional per-specialist schedule; falls back to the salon hours when empty */
    workingHours: jsonb("working_hours").$type<WorkingHour[]>().notNull().default([]),
    isActive: boolean("is_active").notNull().default(true),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [index("staff_salon_idx").on(table.salonId)],
);

/* -------------------------------------------------------------------------- */
/*                                   Reviews                                  */
/* -------------------------------------------------------------------------- */

export const reviews = pgTable(
  "reviews",
  {
    id: serial("id").primaryKey(),
    salonId: integer("salon_id")
      .notNull()
      .references(() => salons.id, { onDelete: "cascade" }),
    userId: integer("user_id").references(() => users.id, { onDelete: "set null" }),
    staffId: integer("staff_id").references(() => staff.id, { onDelete: "set null" }),
    serviceId: integer("service_id").references(() => services.id, { onDelete: "set null" }),
    /** one review per completed appointment */
    appointmentId: integer("appointment_id"),
    rating: integer("rating").notNull(),
    comment: text("comment"),
    isPublished: boolean("is_published").notNull().default(true),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [
    index("reviews_salon_idx").on(table.salonId),
    uniqueIndex("reviews_appointment_unique").on(table.appointmentId),
  ],
);

/* -------------------------------------------------------------------------- */
/*                                   Stories                                  */
/* -------------------------------------------------------------------------- */

export const stories = pgTable(
  "stories",
  {
    id: serial("id").primaryKey(),
    salonId: integer("salon_id")
      .notNull()
      .references(() => salons.id, { onDelete: "cascade" }),
    mediaUrl: text("media_url").notNull(),
    mediaType: storyMediaEnum("media_type").notNull().default("image"),
    caption: varchar("caption", { length: 240 }),
    category: storyCategoryEnum("category").notNull().default("announcement"),
    ctaLabel: varchar("cta_label", { length: 60 }),
    ctaHref: text("cta_href"),
    viewCount: integer("view_count").notNull().default(0),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    expiresAt: timestamp("expires_at", { withTimezone: true }).notNull(),
  },
  (table) => [
    index("stories_salon_idx").on(table.salonId),
    index("stories_expires_idx").on(table.expiresAt),
  ],
);

/* -------------------------------------------------------------------------- */
/*            Phase-2 ready tables (booking / payments) — schema only         */
/* -------------------------------------------------------------------------- */

export const appointments = pgTable(
  "appointments",
  {
    id: serial("id").primaryKey(),
    salonId: integer("salon_id")
      .notNull()
      .references(() => salons.id, { onDelete: "cascade" }),
    serviceId: integer("service_id").references(() => services.id, { onDelete: "set null" }),
    staffId: integer("staff_id").references(() => staff.id, { onDelete: "set null" }),
    customerId: integer("customer_id").references(() => users.id, { onDelete: "set null" }),
    startsAt: timestamp("starts_at", { withTimezone: true }).notNull(),
    endsAt: timestamp("ends_at", { withTimezone: true }).notNull(),
    status: appointmentStatusEnum("status").notNull().default("pending"),
    paymentStatus: paymentStatusEnum("payment_status").notNull().default("unpaid"),
    totalPrice: integer("total_price").notNull().default(0),
    depositAmount: integer("deposit_amount").notNull().default(0),
    checkinCode: varchar("checkin_code", { length: 12 }),
    note: text("note"),
    /** unpaid `pending` bookings are auto-released after this moment */
    holdExpiresAt: timestamp("hold_expires_at", { withTimezone: true }),
    cancelledAt: timestamp("cancelled_at", { withTimezone: true }),
    checkedInAt: timestamp("checked_in_at", { withTimezone: true }),
    completedAt: timestamp("completed_at", { withTimezone: true }),
    reminderSentAt: timestamp("reminder_sent_at", { withTimezone: true }),
    couponId: integer("coupon_id"),
    discountAmount: integer("discount_amount").notNull().default(0),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [
    // guards against double booking of the same specialist on the same slot
    uniqueIndex("appointments_staff_slot_unique").on(table.staffId, table.startsAt),
    index("appointments_salon_idx").on(table.salonId),
    index("appointments_customer_idx").on(table.customerId),
    index("appointments_starts_idx").on(table.startsAt),
  ],
);

export const payments = pgTable(
  "payments",
  {
    id: serial("id").primaryKey(),
    appointmentId: integer("appointment_id").references(() => appointments.id, {
      onDelete: "cascade",
    }),
    userId: integer("user_id").references(() => users.id, { onDelete: "set null" }),
    amount: integer("amount").notNull(),
    gateway: varchar("gateway", { length: 40 }).notNull().default("zarinpal"),
    refId: varchar("ref_id", { length: 80 }),
    status: paymentStatusEnum("status").notNull().default("unpaid"),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [index("payments_appointment_idx").on(table.appointmentId)],
);

/* -------------------------------------------------------------------------- */
/*                       Phase-2: auth, favorites, notify                     */
/* -------------------------------------------------------------------------- */

export const otpCodes = pgTable(
  "otp_codes",
  {
    id: serial("id").primaryKey(),
    phone: varchar("phone", { length: 20 }).notNull(),
    /** sha256(code + phone + OTP_SECRET) — the plain code is never stored */
    codeHash: varchar("code_hash", { length: 64 }).notNull(),
    attempts: integer("attempts").notNull().default(0),
    consumedAt: timestamp("consumed_at", { withTimezone: true }),
    expiresAt: timestamp("expires_at", { withTimezone: true }).notNull(),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [index("otp_phone_idx").on(table.phone, table.expiresAt)],
);

export const favorites = pgTable(
  "favorites",
  {
    id: serial("id").primaryKey(),
    userId: integer("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    salonId: integer("salon_id")
      .notNull()
      .references(() => salons.id, { onDelete: "cascade" }),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [uniqueIndex("favorites_user_salon_unique").on(table.userId, table.salonId)],
);

export const newsletterSubscribers = pgTable(
  "newsletter_subscribers",
  {
    id: serial("id").primaryKey(),
    email: varchar("email", { length: 180 }).notNull(),
    isActive: boolean("is_active").notNull().default(true),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [uniqueIndex("newsletter_email_unique").on(table.email)],
);

export const notifications = pgTable(
  "notifications",
  {
    id: serial("id").primaryKey(),
    userId: integer("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    type: notificationTypeEnum("type").notNull().default("system"),
    title: varchar("title", { length: 160 }).notNull(),
    body: text("body"),
    href: text("href"),
    isRead: boolean("is_read").notNull().default(false),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [index("notifications_user_idx").on(table.userId, table.isRead)],
);

/* -------------------------------------------------------------------------- */
/*                 Phase-3: wallet, withdrawals, coupons, follows              */
/* -------------------------------------------------------------------------- */

export const walletTransactions = pgTable(
  "wallet_transactions",
  {
    id: serial("id").primaryKey(),
    salonId: integer("salon_id")
      .notNull()
      .references(() => salons.id, { onDelete: "cascade" }),
    appointmentId: integer("appointment_id").references(() => appointments.id, {
      onDelete: "set null",
    }),
    type: walletTxTypeEnum("type").notNull(),
    /** signed Toman amount: earnings positive, withdrawals negative */
    amount: integer("amount").notNull(),
    grossAmount: integer("gross_amount"),
    platformFee: integer("platform_fee").notNull().default(0),
    status: walletTxStatusEnum("status").notNull().default("settled"),
    description: varchar("description", { length: 220 }),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [index("wallet_tx_salon_idx").on(table.salonId, table.createdAt)],
);

export const withdrawalRequests = pgTable(
  "withdrawal_requests",
  {
    id: serial("id").primaryKey(),
    salonId: integer("salon_id")
      .notNull()
      .references(() => salons.id, { onDelete: "cascade" }),
    requestedBy: integer("requested_by").references(() => users.id, { onDelete: "set null" }),
    walletTransactionId: integer("wallet_transaction_id").references(() => walletTransactions.id, {
      onDelete: "set null",
    }),
    amount: integer("amount").notNull(),
    iban: varchar("iban", { length: 34 }).notNull(),
    accountHolder: varchar("account_holder", { length: 120 }).notNull(),
    status: withdrawalStatusEnum("status").notNull().default("pending"),
    adminNote: text("admin_note"),
    processedAt: timestamp("processed_at", { withTimezone: true }),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [index("withdrawals_salon_idx").on(table.salonId)],
);

export const coupons = pgTable(
  "coupons",
  {
    id: serial("id").primaryKey(),
    code: varchar("code", { length: 40 }).notNull(),
    /** null = platform-wide coupon */
    salonId: integer("salon_id").references(() => salons.id, { onDelete: "cascade" }),
    type: couponTypeEnum("type").notNull().default("percent"),
    /** percent (1-100) or Toman amount depending on `type` */
    value: integer("value").notNull(),
    maxDiscount: integer("max_discount"),
    minOrder: integer("min_order").notNull().default(0),
    usageLimit: integer("usage_limit"),
    usedCount: integer("used_count").notNull().default(0),
    perUserLimit: integer("per_user_limit").notNull().default(1),
    isActive: boolean("is_active").notNull().default(true),
    startsAt: timestamp("starts_at", { withTimezone: true }),
    expiresAt: timestamp("expires_at", { withTimezone: true }),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [uniqueIndex("coupons_code_unique").on(table.code)],
);

export const follows = pgTable(
  "follows",
  {
    id: serial("id").primaryKey(),
    userId: integer("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    salonId: integer("salon_id")
      .notNull()
      .references(() => salons.id, { onDelete: "cascade" }),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [
    uniqueIndex("follows_user_salon_unique").on(table.userId, table.salonId),
    index("follows_salon_idx").on(table.salonId),
  ],
);

/* -------------------------------------------------------------------------- */
/*                     Phase-4: support tickets & audit log                   */
/* -------------------------------------------------------------------------- */

export const supportTickets = pgTable(
  "support_tickets",
  {
    id: serial("id").primaryKey(),
    /** customer/business author; admins are assigned via assignedTo */
    userId: integer("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    salonId: integer("salon_id").references(() => salons.id, { onDelete: "set null" }),
    appointmentId: integer("appointment_id"),
    subject: ticketSubjectEnum("subject").notNull().default("other"),
    title: varchar("title", { length: 160 }).notNull(),
    status: ticketStatusEnum("status").notNull().default("open"),
    assignedTo: integer("assigned_to").references(() => users.id, { onDelete: "set null" }),
    lastMessageAt: timestamp("last_message_at", { withTimezone: true }).notNull().defaultNow(),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [
    index("tickets_user_idx").on(table.userId),
    index("tickets_status_idx").on(table.status),
  ],
);

export const supportMessages = pgTable(
  "support_messages",
  {
    id: serial("id").primaryKey(),
    ticketId: integer("ticket_id")
      .notNull()
      .references(() => supportTickets.id, { onDelete: "cascade" }),
    senderId: integer("sender_id").references(() => users.id, { onDelete: "set null" }),
    /** true when the message is written by an admin (rendered differently) */
    isAdmin: boolean("is_admin").notNull().default(false),
    body: text("body").notNull(),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [index("ticket_messages_idx").on(table.ticketId)],
);

export const auditLogs = pgTable(
  "audit_logs",
  {
    id: serial("id").primaryKey(),
    actorId: integer("actor_id").references(() => users.id, { onDelete: "set null" }),
    actorName: varchar("actor_name", { length: 120 }),
    action: varchar("action", { length: 80 }).notNull(),
    entityType: varchar("entity_type", { length: 60 }).notNull(),
    entityId: varchar("entity_id", { length: 60 }),
    before: jsonb("before"),
    after: jsonb("after"),
    ip: varchar("ip", { length: 64 }),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [
    index("audit_action_idx").on(table.action),
    index("audit_created_idx").on(table.createdAt),
  ],
);

/* -------------------------------------------------------------------------- */
/*                                Inferred types                              */
/* -------------------------------------------------------------------------- */

export type User = typeof users.$inferSelect;
export type Category = typeof categories.$inferSelect;
export type Salon = typeof salons.$inferSelect;
export type Service = typeof services.$inferSelect;
export type Staff = typeof staff.$inferSelect;
export type Review = typeof reviews.$inferSelect;
export type Story = typeof stories.$inferSelect;
export type Appointment = typeof appointments.$inferSelect;
export type Payment = typeof payments.$inferSelect;
export type OtpCode = typeof otpCodes.$inferSelect;
export type Favorite = typeof favorites.$inferSelect;
export type NewsletterSubscriber = typeof newsletterSubscribers.$inferSelect;
export type Notification = typeof notifications.$inferSelect;
export type WalletTransaction = typeof walletTransactions.$inferSelect;
export type WithdrawalRequest = typeof withdrawalRequests.$inferSelect;
export type Coupon = typeof coupons.$inferSelect;
export type Follow = typeof follows.$inferSelect;
export type SupportTicket = typeof supportTickets.$inferSelect;
export type SupportMessage = typeof supportMessages.$inferSelect;
export type AuditLog = typeof auditLogs.$inferSelect;
