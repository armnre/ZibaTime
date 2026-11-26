import { and, asc, desc, eq, gte, ilike, inArray, or, sql } from "drizzle-orm";

import { db } from "@/db";
import {
  appointments,
  auditLogs,
  coupons,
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
  withdrawalRequests,
} from "@/db/schema";

/* --------------------------------- stats --------------------------------- */

export async function getPlatformStats() {
  const startOfToday = new Date();
  startOfToday.setHours(0, 0, 0, 0);
  const since30 = new Date(startOfToday.getTime() - 29 * 86_400_000);

  const [counts] = await db
    .select({
      users: sql<number>`(select count(*)::int from ${users})`,
      customers: sql<number>`(select count(*)::int from ${users} where role = 'customer')`,
      businesses: sql<number>`(select count(*)::int from ${users} where role = 'business')`,
      salons: sql<number>`(select count(*)::int from ${salons})`,
      activeSalons: sql<number>`(select count(*)::int from ${salons} where status = 'active')`,
      pendingSalons: sql<number>`(select count(*)::int from ${salons} where status = 'pending')`,
      appointments: sql<number>`(select count(*)::int from ${appointments})`,
      reviews: sql<number>`(select count(*)::int from ${reviews})`,
      stories: sql<number>`(select count(*)::int from ${stories} where expires_at > now())`,
      openTickets: sql<number>`(select count(*)::int from ${supportTickets} where status in ('open','in_progress'))`,
      pendingWithdrawals: sql<number>`(select count(*)::int from ${withdrawalRequests} where status = 'pending')`,
    })
    .from(sql`(select 1) as t`);

  const [money] = await db
    .select({
      grossVolume: sql<number>`coalesce(sum(case when ${payments.status} in ('deposit_paid','paid') then ${payments.amount} else 0 end),0)::int`,
      refunded: sql<number>`coalesce(sum(case when ${payments.status} = 'refunded' then -${payments.amount} else 0 end),0)::int`,
      platformFee: sql<number>`(select coalesce(sum(platform_fee),0)::int from ${walletTransactions})`,
    })
    .from(payments);

  const daily = await db
    .select({
      day: sql<string>`to_char(${appointments.startsAt} at time zone 'Asia/Tehran', 'YYYY-MM-DD')`,
      bookings: sql<number>`count(*)::int`,
      revenue: sql<number>`coalesce(sum(case when ${appointments.status} = 'completed' then ${appointments.totalPrice} - ${appointments.discountAmount} else 0 end),0)::int`,
    })
    .from(appointments)
    .where(and(gte(appointments.startsAt, since30), inArray(appointments.status, ["confirmed", "checked_in", "completed"])))
    .groupBy(sql`1`)
    .orderBy(sql`1`);

  const topSalons = await db
    .select({
      id: salons.id,
      name: salons.name,
      slug: salons.slug,
      city: salons.city,
      rating: salons.rating,
      bookings: sql<number>`count(${appointments.id})::int`,
      revenue: sql<number>`coalesce(sum(case when ${appointments.status} = 'completed' then ${appointments.totalPrice} - ${appointments.discountAmount} else 0 end),0)::int`,
    })
    .from(salons)
    .leftJoin(appointments, eq(appointments.salonId, salons.id))
    .groupBy(salons.id, salons.name, salons.slug, salons.city, salons.rating)
    .orderBy(desc(sql`count(${appointments.id})`))
    .limit(8);

  return {
    counts: counts ?? {
      users: 0, customers: 0, businesses: 0, salons: 0, activeSalons: 0,
      pendingSalons: 0, appointments: 0, reviews: 0, stories: 0, openTickets: 0, pendingWithdrawals: 0,
    },
    money: money ?? { grossVolume: 0, refunded: 0, platformFee: 0 },
    daily,
    topSalons,
  };
}

/* -------------------------------- salons --------------------------------- */

export async function adminListSalons(options: { status?: string; q?: string }) {
  const conditions = [
    options.status && options.status !== "all" ? eq(salons.status, options.status as "active") : undefined,
    options.q ? or(ilike(salons.name, `%${options.q}%`), ilike(salons.slug, `%${options.q}%`), ilike(salons.city, `%${options.q}%`)) : undefined,
  ].filter(Boolean);

  return db
    .select({
      salon: salons,
      ownerName: users.fullName,
      ownerPhone: users.phone,
      serviceCount: sql<number>`(select count(*)::int from ${services} where salon_id = ${salons.id})`,
      bookingCount: sql<number>`(select count(*)::int from ${appointments} where salon_id = ${salons.id})`,
    })
    .from(salons)
    .leftJoin(users, eq(salons.ownerId, users.id))
    .where(conditions.length ? and(...conditions) : undefined)
    .orderBy(asc(sql`case ${salons.status} when 'pending' then 0 when 'active' then 1 else 2 end`), desc(salons.createdAt))
    .limit(100);
}

export async function setSalonStatus(input: {
  salonId: number;
  status: "pending" | "active" | "suspended";
}) {
  const [current] = await db.select().from(salons).where(eq(salons.id, input.salonId)).limit(1);
  const [updated] = await db
    .update(salons)
    .set({ status: input.status })
    .where(eq(salons.id, input.salonId))
    .returning();
  return { before: current?.status ?? null, after: updated?.status ?? null };
}

/* -------------------------------- users ---------------------------------- */

export async function adminListUsers(options: { q?: string; role?: string }) {
  const conditions = [
    options.role && options.role !== "all" ? eq(users.role, options.role as "customer") : undefined,
    options.q
      ? or(ilike(users.fullName, `%${options.q}%`), ilike(users.phone, `%${options.q}%`), ilike(users.email, `%${options.q}%`))
      : undefined,
  ].filter(Boolean);

  return db
    .select({
      user: users,
      bookingCount: sql<number>`(select count(*)::int from ${appointments} where customer_id = ${users.id})`,
      salonCount: sql<number>`(select count(*)::int from ${salons} where owner_id = ${users.id})`,
    })
    .from(users)
    .where(conditions.length ? and(...conditions) : undefined)
    .orderBy(desc(users.createdAt))
    .limit(200);
}

export async function setUserRole(userId: number, role: "customer" | "business" | "admin") {
  const [current] = await db.select({ role: users.role }).from(users).where(eq(users.id, userId)).limit(1);
  const [updated] = await db.update(users).set({ role }).where(eq(users.id, userId)).returning({ role: users.role });
  return { before: current?.role ?? null, after: updated?.role ?? null };
}

export async function setUserActive(userId: number, isActive: boolean) {
  const [current] = await db.select({ isActive: users.isActive }).from(users).where(eq(users.id, userId)).limit(1);
  const [updated] = await db.update(users).set({ isActive }).where(eq(users.id, userId)).returning({ isActive: users.isActive });
  return { before: current?.isActive ?? null, after: updated?.isActive ?? null };
}

/* ------------------------- payments & withdrawals ------------------------ */

export async function adminListPayments(limit = 100) {
  return db
    .select({
      payment: payments,
      userName: users.fullName,
      userPhone: users.phone,
      salonName: salons.name,
    })
    .from(payments)
    .leftJoin(users, eq(payments.userId, users.id))
    .leftJoin(appointments, eq(payments.appointmentId, appointments.id))
    .leftJoin(salons, eq(appointments.salonId, salons.id))
    .orderBy(desc(payments.createdAt))
    .limit(limit);
}

export async function adminListWithdrawals(status?: string) {
  return db
    .select({
      request: withdrawalRequests,
      salonName: salons.name,
      requesterName: users.fullName,
    })
    .from(withdrawalRequests)
    .innerJoin(salons, eq(withdrawalRequests.salonId, salons.id))
    .leftJoin(users, eq(withdrawalRequests.requestedBy, users.id))
    .where(status && status !== "all" ? eq(withdrawalRequests.status, status as "pending") : undefined)
    .orderBy(asc(sql`case ${withdrawalRequests.status} when 'pending' then 0 else 1 end`), desc(withdrawalRequests.createdAt));
}

/** Approve → mark the wallet transaction settled; Reject → release the held amount. */
export async function decideWithdrawal(input: {
  requestId: number;
  decision: "approve" | "reject";
  note?: string;
}) {
  return db.transaction(async (tx) => {
    const [request] = await tx
      .select()
      .from(withdrawalRequests)
      .where(eq(withdrawalRequests.id, input.requestId))
      .limit(1);
    if (!request) return { before: null, after: null };
    if (request.status !== "pending") return { before: request.status, after: request.status };

    const after = input.decision === "approve" ? "paid" : "rejected";
    await tx
      .update(withdrawalRequests)
      .set({ status: after, adminNote: input.note, processedAt: new Date() })
      .where(eq(withdrawalRequests.id, request.id));

    if (request.walletTransactionId) {
      await tx
        .update(walletTransactions)
        .set({
          status: input.decision === "approve" ? "settled" : "rejected",
          type: input.decision === "approve" ? "payout" : "adjustment",
          description: `${request.amount.toLocaleString("fa-IR")} تومان ${input.decision === "approve" ? "واریز شد" : "درخواست رد شد"}${input.note ? ` — ${input.note}` : ""}`,
        })
        .where(eq(walletTransactions.id, request.walletTransactionId));
    }

    return { before: request.status, after };
  });
}

/* ------------------------------ moderation ------------------------------- */

export async function adminListStories() {
  const rows = await db
    .select({
      story: stories,
      salonName: salons.name,
      slug: salons.slug,
      live: sql<boolean>`${stories.expiresAt} > now()`,
    })
    .from(stories)
    .innerJoin(salons, eq(stories.salonId, salons.id))
    .orderBy(desc(stories.createdAt))
    .limit(80);
  return rows;
}

export async function adminDeleteStory(id: number) {
  const [current] = await db.select({ caption: stories.caption, expiresAt: stories.expiresAt }).from(stories).where(eq(stories.id, id)).limit(1);
  await db.delete(stories).where(eq(stories.id, id));
  return current ?? null;
}

export async function adminListCoupons() {
  return db
    .select({ coupon: coupons, salonName: salons.name })
    .from(coupons)
    .leftJoin(salons, eq(coupons.salonId, salons.id))
    .orderBy(desc(coupons.createdAt));
}

export async function adminSetCouponActive(id: number, isActive: boolean) {
  const [current] = await db.select({ isActive: coupons.isActive }).from(coupons).where(eq(coupons.id, id)).limit(1);
  const [updated] = await db.update(coupons).set({ isActive }).where(eq(coupons.id, id)).returning({ isActive: coupons.isActive });
  return { before: current?.isActive ?? null, after: updated?.isActive ?? null };
}

/* -------------------------------- support -------------------------------- */

export async function adminListTickets(status?: string) {
  const [rows, counts] = await Promise.all([
    db
      .select({
        ticket: supportTickets,
        userName: users.fullName,
        userPhone: users.phone,
        salonName: salons.name,
        messages: sql<number>`(select count(*)::int from ${supportMessages} where ticket_id = ${supportTickets.id})`,
      })
      .from(supportTickets)
      .innerJoin(users, eq(supportTickets.userId, users.id))
      .leftJoin(salons, eq(supportTickets.salonId, salons.id))
      .where(status && status !== "all" ? eq(supportTickets.status, status as "open") : undefined)
      .orderBy(asc(sql`case ${supportTickets.status} when 'open' then 0 when 'in_progress' then 1 else 2 end`), desc(supportTickets.lastMessageAt))
      .limit(100),
    db
      .select({
        open: sql<number>`count(*) filter (where status = 'open')::int`,
        inProgress: sql<number>`count(*) filter (where status = 'in_progress')::int`,
        resolved: sql<number>`count(*) filter (where status in ('resolved','closed'))::int`,
      })
      .from(supportTickets),
  ]);

  return { items: rows, counts: counts[0] ?? { open: 0, inProgress: 0, resolved: 0 } };
}

export async function getTicketThread(ticketId: number) {
  const [ticket] = await db
    .select({
      ticket: supportTickets,
      userName: users.fullName,
      userPhone: users.phone,
      salonName: salons.name,
      salonSlug: salons.slug,
    })
    .from(supportTickets)
    .innerJoin(users, eq(supportTickets.userId, users.id))
    .leftJoin(salons, eq(supportTickets.salonId, salons.id))
    .where(eq(supportTickets.id, ticketId))
    .limit(1);
  if (!ticket) return null;

  const messages = await db
    .select({ message: supportMessages, senderName: users.fullName })
    .from(supportMessages)
    .leftJoin(users, eq(supportMessages.senderId, users.id))
    .where(eq(supportMessages.ticketId, ticketId))
    .orderBy(asc(supportMessages.createdAt));

  return { ...ticket, messages };
}

export async function addTicketMessage(input: {
  ticketId: number;
  senderId: number | null;
  body: string;
  isAdmin: boolean;
}) {
  const [created] = await db
    .insert(supportMessages)
    .values({ ticketId: input.ticketId, senderId: input.senderId, body: input.body, isAdmin: input.isAdmin })
    .returning();

  await db
    .update(supportTickets)
    .set({
      lastMessageAt: new Date(),
      ...(input.isAdmin ? { status: "in_progress" as const } : {}),
    })
    .where(eq(supportTickets.id, input.ticketId));

  return created;
}

export async function setTicketStatus(ticketId: number, status: "open" | "in_progress" | "resolved" | "closed") {
  const [current] = await db.select({ status: supportTickets.status }).from(supportTickets).where(eq(supportTickets.id, ticketId)).limit(1);
  const [updated] = await db.update(supportTickets).set({ status }).where(eq(supportTickets.id, ticketId)).returning({ status: supportTickets.status });
  return { before: current?.status ?? null, after: updated?.status ?? null };
}

/* ------------------------------- audit log ------------------------------- */

export async function adminListAuditLogs(options: { action?: string; page?: number }) {
  const page = Math.max(1, options.page ?? 1);
  const rows = await db
    .select({ log: auditLogs, total: sql<number>`count(*) over()::int` })
    .from(auditLogs)
    .where(options.action && options.action !== "all" ? eq(auditLogs.action, options.action) : undefined)
    .orderBy(desc(auditLogs.createdAt))
    .limit(25)
    .offset((page - 1) * 25);

  return {
    items: rows.map((row) => row.log),
    total: rows[0]?.total ?? 0,
    page,
    pageCount: Math.max(1, Math.ceil((rows[0]?.total ?? 0) / 25)),
  };
}

export async function listStaffBySalon(salonId: number) {
  return db.select({ id: staff.id, name: staff.name }).from(staff).where(eq(staff.salonId, salonId));
}
