import { and, asc, desc, eq, gte, inArray, lt, sql } from "drizzle-orm";

import { db } from "@/db";
import {
  appointments,
  salons,
  services,
  staff,
  users,
  type Salon,
  type User,
} from "@/db/schema";
import { getCurrentUser } from "@/server/auth/session";

export class ForbiddenError extends Error {
  constructor(message = "شما به این بخش دسترسی ندارید") {
    super(message);
    this.name = "ForbiddenError";
  }
}

/** Salons owned by a business user (admins see everything). */
export async function listOwnedSalons(user: User): Promise<Salon[]> {
  if (user.role === "admin") return db.select().from(salons).orderBy(asc(salons.id));
  return db.select().from(salons).where(eq(salons.ownerId, user.id)).orderBy(asc(salons.id));
}

/**
 * Resolves the current business context: signed-in owner + the salon being managed.
 * `salonId` lets an owner of several salons switch between them.
 */
export async function getBusinessContext(salonId?: number | null) {
  const user = await getCurrentUser();
  if (!user) return null;
  if (user.role !== "business" && user.role !== "admin") return { user, salon: null, salons: [] };

  const owned = await listOwnedSalons(user);
  const salon = (salonId ? owned.find((item) => item.id === salonId) : undefined) ?? owned[0] ?? null;
  return { user, salon, salons: owned };
}

export async function requireBusinessContext(salonId?: number | null) {
  const context = await getBusinessContext(salonId);
  if (!context?.user) throw new ForbiddenError("ابتدا وارد شوید");
  if (!context.salon) throw new ForbiddenError("هیچ کسب‌وکاری به حساب شما متصل نیست");
  return { user: context.user, salon: context.salon, salons: context.salons };
}

/** True when `user` may manage `salonId`. */
export async function canManageSalon(user: User, salonId: number): Promise<boolean> {
  if (user.role === "admin") return true;
  if (user.role !== "business") return false;
  const [row] = await db
    .select({ id: salons.id })
    .from(salons)
    .where(and(eq(salons.id, salonId), eq(salons.ownerId, user.id)))
    .limit(1);
  return Boolean(row);
}

/* -------------------------------------------------------------------------- */
/*                              Dashboard queries                             */
/* -------------------------------------------------------------------------- */

export type CalendarAppointment = {
  id: number;
  startsAt: Date;
  endsAt: Date;
  status: string;
  paymentStatus: string;
  totalPrice: number;
  depositAmount: number;
  checkinCode: string | null;
  staffId: number | null;
  staffName: string | null;
  serviceName: string | null;
  customerName: string | null;
  customerPhone: string | null;
};

export async function getSalonAppointments(options: {
  salonId: number;
  from: Date;
  to: Date;
  staffId?: number | null;
}): Promise<CalendarAppointment[]> {
  return db
    .select({
      id: appointments.id,
      startsAt: appointments.startsAt,
      endsAt: appointments.endsAt,
      status: appointments.status,
      paymentStatus: appointments.paymentStatus,
      totalPrice: appointments.totalPrice,
      depositAmount: appointments.depositAmount,
      checkinCode: appointments.checkinCode,
      staffId: appointments.staffId,
      staffName: staff.name,
      serviceName: services.name,
      customerName: users.fullName,
      customerPhone: users.phone,
    })
    .from(appointments)
    .leftJoin(staff, eq(appointments.staffId, staff.id))
    .leftJoin(services, eq(appointments.serviceId, services.id))
    .leftJoin(users, eq(appointments.customerId, users.id))
    .where(
      and(
        eq(appointments.salonId, options.salonId),
        gte(appointments.startsAt, options.from),
        lt(appointments.startsAt, options.to),
        options.staffId ? eq(appointments.staffId, options.staffId) : undefined,
      ),
    )
    .orderBy(asc(appointments.startsAt));
}

export async function getSalonStats(salonId: number) {
  const startOfToday = new Date();
  startOfToday.setHours(0, 0, 0, 0);
  const endOfToday = new Date(startOfToday.getTime() + 86_400_000);
  const since30 = new Date(startOfToday.getTime() - 29 * 86_400_000);

  const [today] = await db
    .select({
      count: sql<number>`count(*)::int`,
      revenue: sql<number>`coalesce(sum(case when ${appointments.status} in ('confirmed','checked_in','completed') then ${appointments.totalPrice} - ${appointments.discountAmount} else 0 end),0)::int`,
    })
    .from(appointments)
    .where(
      and(
        eq(appointments.salonId, salonId),
        gte(appointments.startsAt, startOfToday),
        lt(appointments.startsAt, endOfToday),
        inArray(appointments.status, ["pending", "confirmed", "checked_in", "completed"]),
      ),
    );

  const daily = await db
    .select({
      day: sql<string>`to_char(${appointments.startsAt} at time zone 'Asia/Tehran', 'YYYY-MM-DD')`,
      count: sql<number>`count(*)::int`,
      revenue: sql<number>`coalesce(sum(case when ${appointments.status} = 'completed' then ${appointments.totalPrice} - ${appointments.discountAmount} else 0 end),0)::int`,
    })
    .from(appointments)
    .where(
      and(
        eq(appointments.salonId, salonId),
        gte(appointments.startsAt, since30),
        lt(appointments.startsAt, endOfToday),
        inArray(appointments.status, ["confirmed", "checked_in", "completed"]),
      ),
    )
    .groupBy(sql`1`)
    .orderBy(sql`1`);

  const [totals] = await db
    .select({
      total: sql<number>`count(*)::int`,
      completed: sql<number>`count(*) filter (where ${appointments.status} = 'completed')::int`,
      cancelled: sql<number>`count(*) filter (where ${appointments.status} = 'cancelled')::int`,
      customers: sql<number>`count(distinct ${appointments.customerId})::int`,
    })
    .from(appointments)
    .where(eq(appointments.salonId, salonId));

  return {
    todayCount: today?.count ?? 0,
    todayRevenue: today?.revenue ?? 0,
    daily,
    totals: totals ?? { total: 0, completed: 0, cancelled: 0, customers: 0 },
  };
}

export async function getSalonCustomers(salonId: number) {
  return db
    .select({
      id: users.id,
      fullName: users.fullName,
      phone: users.phone,
      visits: sql<number>`count(*)::int`,
      completed: sql<number>`count(*) filter (where ${appointments.status} = 'completed')::int`,
      spent: sql<number>`coalesce(sum(case when ${appointments.status} = 'completed' then ${appointments.totalPrice} - ${appointments.discountAmount} else 0 end),0)::int`,
      lastVisit: sql<Date>`max(${appointments.startsAt})`,
    })
    .from(appointments)
    .innerJoin(users, eq(appointments.customerId, users.id))
    .where(eq(appointments.salonId, salonId))
    .groupBy(users.id, users.fullName, users.phone)
    .orderBy(desc(sql`max(${appointments.startsAt})`));
}
