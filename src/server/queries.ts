import { and, asc, desc, eq, gt, inArray, sql } from "drizzle-orm";

import { db } from "@/db";
import { salonIdsWithAvailabilityToday } from "@/server/availability";
import {
  categories,
  reviews,
  salons,
  services,
  staff,
  stories,
  users,
  type Category,
  type Salon,
  type Service,
  type Staff,
  type Story,
} from "@/db/schema";

export type StoryWithSalon = Story & {
  salonSlug: string;
  salonName: string;
  salonAvatar: string;
};

export type SalonStoryGroup = {
  salonId: number;
  salonSlug: string;
  salonName: string;
  salonAvatar: string;
  stories: Story[];
};

export type ReviewWithAuthor = {
  id: number;
  rating: number;
  comment: string | null;
  createdAt: Date;
  authorName: string;
  authorAvatar: string | null;
};

export type ServiceWithCategory = Service & {
  categoryName: string | null;
  categorySlug: string | null;
};

export type SalonDetail = {
  salon: Salon;
  services: ServiceWithCategory[];
  staff: Staff[];
  reviews: ReviewWithAuthor[];
  stories: Story[];
};

/* -------------------------------------------------------------------------- */

export async function getCategories(): Promise<Category[]> {
  return db.select().from(categories).orderBy(asc(categories.sortOrder), asc(categories.id));
}

export async function getSalons(options?: {
  featured?: boolean;
  limit?: number;
  city?: string;
}): Promise<Salon[]> {
  const conditions = [eq(salons.status, "active")];
  if (options?.featured) conditions.push(eq(salons.isFeatured, true));
  if (options?.city) conditions.push(eq(salons.city, options.city));

  return db
    .select()
    .from(salons)
    .where(and(...conditions))
    .orderBy(desc(salons.rating), desc(salons.reviewCount))
    .limit(options?.limit ?? 24);
}

/** Top service tags for salon cards — derived from real service rows. */
export async function getSalonServiceTags(
  salonIds: number[],
): Promise<Record<number, string[]>> {
  if (salonIds.length === 0) return {};
  const rows = await db
    .select({
      salonId: services.salonId,
      categoryName: categories.name,
    })
    .from(services)
    .leftJoin(categories, eq(services.categoryId, categories.id))
    .where(inArray(services.salonId, salonIds));

  const map: Record<number, string[]> = {};
  for (const row of rows) {
    if (!row.categoryName) continue;
    const list = (map[row.salonId] ??= []);
    if (!list.includes(row.categoryName) && list.length < 3) list.push(row.categoryName);
  }
  return map;
}

/** Real (phase-1) search used by the hero search box. */
export async function searchSalons(options: {
  query?: string;
  city?: string;
  featured?: boolean;
  limit?: number;
}): Promise<Salon[]> {
  const conditions = [eq(salons.status, "active")];
  if (options.city) conditions.push(eq(salons.city, options.city));

  const term = options.query?.trim();
  if (term) {
    const like = `%${term}%`;
    conditions.push(
      sql`(${salons.name} ILIKE ${like} OR ${salons.district} ILIKE ${like} OR ${salons.city} ILIKE ${like} OR ${salons.tagline} ILIKE ${like} OR EXISTS (
        SELECT 1 FROM ${services} sv
        LEFT JOIN ${categories} ct ON ct.id = sv.category_id
        WHERE sv.salon_id = "salons"."id" AND (sv.name ILIKE ${like} OR ct.name ILIKE ${like})
      ))`,
    );
  } else if (options.featured) {
    conditions.push(eq(salons.isFeatured, true));
  }

  return db
    .select()
    .from(salons)
    .where(and(...conditions))
    .orderBy(desc(salons.rating), desc(salons.reviewCount))
    .limit(options.limit ?? 12);
}

export type MarketplaceFilters = {
  q?: string;
  city?: string;
  district?: string;
  category?: string;
  minPrice?: number;
  maxPrice?: number;
  minRating?: number;
  availableToday?: boolean;
  sort?: "popular" | "rating" | "cheapest" | "newest";
  page?: number;
  perPage?: number;
};

export type MarketplaceSalon = Salon & {
  tags: string[];
  minPrice: number | null;
  serviceCount: number;
};

export type MarketplaceResult = {
  items: MarketplaceSalon[];
  total: number;
  page: number;
  perPage: number;
  pageCount: number;
};

/** Full marketplace search: text, city/district, category, price, rating, sorting, paging. */
export async function searchMarketplace(filters: MarketplaceFilters): Promise<MarketplaceResult> {
  const page = Math.max(1, filters.page ?? 1);
  const perPage = Math.min(Math.max(filters.perPage ?? 12, 4), 48);
  const conditions = [eq(salons.status, "active")];

  if (filters.city) conditions.push(eq(salons.city, filters.city));
  if (filters.district) conditions.push(eq(salons.district, filters.district));
  if (typeof filters.minRating === "number" && filters.minRating > 0) {
    conditions.push(sql`${salons.rating} >= ${filters.minRating}`);
  }

  const term = filters.q?.trim();
  if (term) {
    const like = `%${term}%`;
    conditions.push(
      sql`(${salons.name} ILIKE ${like} OR ${salons.district} ILIKE ${like} OR ${salons.city} ILIKE ${like} OR ${salons.tagline} ILIKE ${like} OR EXISTS (
        SELECT 1 FROM ${services} sv
        LEFT JOIN ${categories} ct ON ct.id = sv.category_id
        WHERE sv.salon_id = "salons"."id" AND (sv.name ILIKE ${like} OR ct.name ILIKE ${like})
      ))`,
    );
  }

  if (filters.category) {
    conditions.push(
      sql`EXISTS (
        SELECT 1 FROM ${services} sv
        JOIN ${categories} ct ON ct.id = sv.category_id
        WHERE sv.salon_id = "salons"."id" AND sv.is_active = true AND ct.slug = ${filters.category}
      )`,
    );
  }

  if (typeof filters.minPrice === "number") {
    conditions.push(
      sql`EXISTS (SELECT 1 FROM ${services} sv WHERE sv.salon_id = "salons"."id" AND sv.is_active = true AND sv.price >= ${filters.minPrice})`,
    );
  }
  if (typeof filters.maxPrice === "number") {
    conditions.push(
      sql`EXISTS (SELECT 1 FROM ${services} sv WHERE sv.salon_id = "salons"."id" AND sv.is_active = true AND sv.price <= ${filters.maxPrice})`,
    );
  }

  const where = and(...conditions);

  const orderBy = (() => {
    switch (filters.sort) {
      case "rating":
        return [desc(salons.rating), desc(salons.reviewCount)];
      case "cheapest":
        return [asc(sql`coalesce((select min(sv.price) from ${services} sv where sv.salon_id = "salons"."id" and sv.is_active = true), 999999999)`)];
      case "newest":
        return [desc(salons.createdAt)];
      default:
        return [desc(salons.isFeatured), desc(salons.reviewCount), desc(salons.rating)];
    }
  })();

  const rows = await db
    .select({
      salon: salons,
      minPrice: sql<number | null>`(select min(sv.price)::int from ${services} sv where sv.salon_id = "salons"."id" and sv.is_active = true)`,
      serviceCount: sql<number>`(select count(*)::int from ${services} sv where sv.salon_id = "salons"."id" and sv.is_active = true)`,
      total: sql<number>`count(*) over()::int`,
    })
    .from(salons)
    .where(where)
    .orderBy(...orderBy)
    .limit(filters.availableToday ? 200 : perPage)
    .offset(filters.availableToday ? 0 : (page - 1) * perPage);

  let items = rows;
  let total = rows[0]?.total ?? 0;

  if (filters.availableToday) {
    const openIds = await salonIdsWithAvailabilityToday(rows.map((row) => row.salon.id));
    items = rows.filter((row) => openIds.has(row.salon.id));
    total = items.length;
    items = items.slice((page - 1) * perPage, page * perPage);
  }

  const tags = await getSalonServiceTags(items.map((row) => row.salon.id));

  return {
    items: items.map((row) => ({
      ...row.salon,
      tags: tags[row.salon.id] ?? [],
      minPrice: row.minPrice,
      serviceCount: row.serviceCount,
    })),
    total,
    page,
    perPage,
    pageCount: Math.max(1, Math.ceil(total / perPage)),
  };
}

export async function getServiceCountsByCategory(): Promise<Record<number, number>> {
  const rows = await db
    .select({ categoryId: services.categoryId, count: sql<number>`count(*)::int` })
    .from(services)
    .where(eq(services.isActive, true))
    .groupBy(services.categoryId);

  const map: Record<number, number> = {};
  for (const row of rows) {
    if (row.categoryId !== null) map[row.categoryId] = row.count;
  }
  return map;
}

export async function getCities(): Promise<{ city: string; count: number }[]> {
  const rows = await db
    .select({ city: salons.city, count: sql<number>`count(*)::int` })
    .from(salons)
    .where(eq(salons.status, "active"))
    .groupBy(salons.city)
    .orderBy(desc(sql`count(*)`));
  return rows;
}

export async function getDistricts(): Promise<{ city: string; district: string; count: number }[]> {
  return db
    .select({
      city: salons.city,
      district: salons.district,
      count: sql<number>`count(*)::int`,
    })
    .from(salons)
    .where(eq(salons.status, "active"))
    .groupBy(salons.city, salons.district)
    .orderBy(desc(sql`count(*)`));
}

export async function getSalonBySlug(slug: string): Promise<SalonDetail | null> {
  const [salon] = await db.select().from(salons).where(eq(salons.slug, slug)).limit(1);
  if (!salon) return null;

  const [salonServices, salonStaff, salonReviews, salonStories] = await Promise.all([
    db
      .select({
        id: services.id,
        salonId: services.salonId,
        categoryId: services.categoryId,
        name: services.name,
        description: services.description,
        price: services.price,
        durationMinutes: services.durationMinutes,
        isActive: services.isActive,
        sortOrder: services.sortOrder,
        createdAt: services.createdAt,
        categoryName: categories.name,
        categorySlug: categories.slug,
      })
      .from(services)
      .leftJoin(categories, eq(services.categoryId, categories.id))
      .where(and(eq(services.salonId, salon.id), eq(services.isActive, true)))
      .orderBy(asc(services.sortOrder), asc(services.id)),
    db
      .select()
      .from(staff)
      .where(and(eq(staff.salonId, salon.id), eq(staff.isActive, true)))
      .orderBy(desc(staff.rating)),
    db
      .select({
        id: reviews.id,
        rating: reviews.rating,
        comment: reviews.comment,
        createdAt: reviews.createdAt,
        authorName: users.fullName,
        authorAvatar: users.avatarUrl,
      })
      .from(reviews)
      .leftJoin(users, eq(reviews.userId, users.id))
      .where(and(eq(reviews.salonId, salon.id), eq(reviews.isPublished, true)))
      .orderBy(desc(reviews.createdAt))
      .limit(12),
    getActiveStoriesBySalonId(salon.id),
  ]);

  return {
    salon,
    services: salonServices,
    staff: salonStaff,
    reviews: salonReviews.map((review) => ({
      ...review,
      authorName: review.authorName ?? "کاربر زیبا تایم",
    })),
    stories: salonStories,
  };
}

/** Only non-expired stories — expiry is enforced in SQL, never in the UI. */
export async function getActiveStoriesBySalonId(salonId: number): Promise<Story[]> {
  return db
    .select()
    .from(stories)
    .where(and(eq(stories.salonId, salonId), gt(stories.expiresAt, new Date())))
    .orderBy(asc(stories.createdAt));
}

export async function getActiveStoriesBySlug(slug: string): Promise<Story[]> {
  const [salon] = await db
    .select({ id: salons.id })
    .from(salons)
    .where(eq(salons.slug, slug))
    .limit(1);
  if (!salon) return [];
  return getActiveStoriesBySalonId(salon.id);
}

/** Grouped active stories used by the home page story rail. */
export async function getFeaturedStoryGroups(limit = 12): Promise<SalonStoryGroup[]> {
  const rows = await db
    .select({
      story: stories,
      salonId: salons.id,
      salonSlug: salons.slug,
      salonName: salons.name,
      salonLogo: salons.logoImage,
      salonCover: salons.coverImage,
    })
    .from(stories)
    .innerJoin(salons, eq(stories.salonId, salons.id))
    .where(and(gt(stories.expiresAt, new Date()), eq(salons.status, "active")))
    .orderBy(desc(stories.createdAt));

  const groups = new Map<number, SalonStoryGroup>();
  for (const row of rows) {
    const group = groups.get(row.salonId) ?? {
      salonId: row.salonId,
      salonSlug: row.salonSlug,
      salonName: row.salonName,
      salonAvatar: row.salonLogo ?? row.salonCover,
      stories: [],
    };
    group.stories.push(row.story);
    groups.set(row.salonId, group);
  }

  return Array.from(groups.values())
    .map((group) => ({
      ...group,
      stories: group.stories.sort((a, b) => a.createdAt.getTime() - b.createdAt.getTime()),
    }))
    .slice(0, limit);
}

export type CreateStoryInput = {
  salonId?: number;
  salonSlug?: string;
  mediaUrl: string;
  mediaType?: "image" | "video";
  caption?: string;
  category?: "discount" | "new_service" | "portfolio" | "announcement";
  ctaLabel?: string;
  ctaHref?: string;
  /** defaults to the platform-wide 24h lifetime */
  lifetimeHours?: number;
};

export async function createStory(input: CreateStoryInput): Promise<Story | null> {
  let salonId = input.salonId ?? null;
  if (!salonId && input.salonSlug) {
    const [salon] = await db
      .select({ id: salons.id })
      .from(salons)
      .where(eq(salons.slug, input.salonSlug))
      .limit(1);
    salonId = salon?.id ?? null;
  }
  if (!salonId) return null;

  const lifetime = (input.lifetimeHours ?? 24) * 3_600_000;
  const [created] = await db
    .insert(stories)
    .values({
      salonId,
      mediaUrl: input.mediaUrl,
      mediaType: input.mediaType ?? "image",
      caption: input.caption,
      category: input.category ?? "announcement",
      ctaLabel: input.ctaLabel,
      ctaHref: input.ctaHref,
      expiresAt: new Date(Date.now() + lifetime),
    })
    .returning();

  return created ?? null;
}

export async function getPlatformStats() {
  const [row] = await db
    .select({
      salonCount: sql<number>`(select count(*)::int from ${salons} where ${salons.status} = 'active')`,
      serviceCount: sql<number>`(select count(*)::int from ${services})`,
      staffCount: sql<number>`(select count(*)::int from ${staff})`,
      reviewCount: sql<number>`(select count(*)::int from ${reviews})`,
    })
    .from(sql`(select 1) as t`);
  return row ?? { salonCount: 0, serviceCount: 0, staffCount: 0, reviewCount: 0 };
}
