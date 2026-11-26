import { and, desc, eq, isNull, sql } from "drizzle-orm";

import { db } from "@/db";
import { appointments, reviews, salons, services, staff, users } from "@/db/schema";
import { notifyUser } from "@/server/notifications";

export type CreateReviewResult = { ok: true; reviewId: number } | { ok: false; error: string };

/** Recomputes the live aggregate from the reviews table (never a seeded constant). */
export async function recalculateSalonRating(salonId: number) {
  const [agg] = await db
    .select({
      avg: sql<number>`coalesce(avg(${reviews.rating}),0)::float`,
      count: sql<number>`count(*)::int`,
    })
    .from(reviews)
    .where(and(eq(reviews.salonId, salonId), eq(reviews.isPublished, true)));

  const rating = Math.round((agg?.avg ?? 0) * 10) / 10;
  await db
    .update(salons)
    .set({ rating, reviewCount: agg?.count ?? 0 })
    .where(eq(salons.id, salonId));

  // keep per-specialist rating in sync as well
  await db.execute(sql`
    update ${staff} s set rating = coalesce((
      select round(avg(r.rating)::numeric, 1) from ${reviews} r
      where r.staff_id = s.id and r.is_published = true
    ), s.rating)
    where s.salon_id = ${salonId}
  `);

  return { rating, reviewCount: agg?.count ?? 0 };
}

export async function createReview(input: {
  userId: number;
  appointmentId: number;
  rating: number;
  comment?: string;
}): Promise<CreateReviewResult> {
  const [appointment] = await db
    .select()
    .from(appointments)
    .where(and(eq(appointments.id, input.appointmentId), eq(appointments.customerId, input.userId)))
    .limit(1);

  if (!appointment) return { ok: false, error: "نوبتی با این مشخصات برای شما پیدا نشد" };
  if (appointment.status !== "completed") {
    return { ok: false, error: "فقط برای نوبت‌های انجام‌شده می‌توانید نظر ثبت کنید" };
  }

  const [existing] = await db
    .select({ id: reviews.id })
    .from(reviews)
    .where(eq(reviews.appointmentId, appointment.id))
    .limit(1);
  if (existing) return { ok: false, error: "برای این نوبت قبلاً نظر ثبت کرده‌اید" };

  try {
    const [created] = await db
      .insert(reviews)
      .values({
        salonId: appointment.salonId,
        userId: input.userId,
        staffId: appointment.staffId,
        serviceId: appointment.serviceId,
        appointmentId: appointment.id,
        rating: input.rating,
        comment: input.comment,
      })
      .returning({ id: reviews.id });

    await recalculateSalonRating(appointment.salonId);

    const [salon] = await db
      .select({ ownerId: salons.ownerId, name: salons.name, slug: salons.slug })
      .from(salons)
      .where(eq(salons.id, appointment.salonId))
      .limit(1);
    if (salon?.ownerId) {
      await notifyUser(salon.ownerId, "review_received", {
        title: `نظر جدید برای ${salon.name}`,
        body: `امتیاز ${input.rating} از ۵${input.comment ? ` — «${input.comment.slice(0, 80)}»` : ""}`,
        href: `/${salon.slug}#reviews`,
      });
    }

    return { ok: true, reviewId: created.id };
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    if (message.includes("reviews_appointment_unique")) {
      return { ok: false, error: "برای این نوبت قبلاً نظر ثبت کرده‌اید" };
    }
    throw error;
  }
}

/** Completed appointments of a customer that still have no review. */
export async function listReviewableAppointments(userId: number) {
  return db
    .select({
      id: appointments.id,
      salonId: appointments.salonId,
      salonName: salons.name,
      serviceName: services.name,
      staffName: staff.name,
      startsAt: appointments.startsAt,
    })
    .from(appointments)
    .innerJoin(salons, eq(appointments.salonId, salons.id))
    .leftJoin(services, eq(appointments.serviceId, services.id))
    .leftJoin(staff, eq(appointments.staffId, staff.id))
    .leftJoin(reviews, eq(reviews.appointmentId, appointments.id))
    .where(
      and(
        eq(appointments.customerId, userId),
        eq(appointments.status, "completed"),
        isNull(reviews.id),
      ),
    )
    .orderBy(desc(appointments.startsAt));
}

export async function listSalonReviews(salonId: number, page = 1, perPage = 6) {
  const rows = await db
    .select({
      id: reviews.id,
      rating: reviews.rating,
      comment: reviews.comment,
      createdAt: reviews.createdAt,
      authorName: users.fullName,
      authorAvatar: users.avatarUrl,
      staffName: staff.name,
      total: sql<number>`count(*) over()::int`,
    })
    .from(reviews)
    .leftJoin(users, eq(reviews.userId, users.id))
    .leftJoin(staff, eq(reviews.staffId, staff.id))
    .where(and(eq(reviews.salonId, salonId), eq(reviews.isPublished, true)))
    .orderBy(desc(reviews.createdAt))
    .limit(perPage)
    .offset((page - 1) * perPage);

  return {
    items: rows.map((row) => ({ ...row, authorName: row.authorName ?? "کاربر زیبا تایم" })),
    total: rows[0]?.total ?? 0,
    page,
    perPage,
    pageCount: Math.max(1, Math.ceil((rows[0]?.total ?? 0) / perPage)),
  };
}
