import { AppPromo } from "@/features/home/app-promo";
import { CategorySlider } from "@/features/home/category-slider";
import { Districts } from "@/features/home/districts";
import { Hero } from "@/features/home/hero";
import { PopularSalons } from "@/features/home/popular-salons";
import { WhyUs } from "@/features/home/why-us";
import { StoryRail } from "@/features/stories/story-rail";
import { serializeStoryGroup } from "@/features/stories/types";
import { getCurrentUser } from "@/server/auth/session";
import { db } from "@/db";
import { follows } from "@/db/schema";
import { eq } from "drizzle-orm";
import {
  getCategories,
  getCities,
  getDistricts,
  getFeaturedStoryGroups,
  getPlatformStats,
  getSalonServiceTags,
  getServiceCountsByCategory,
  searchSalons,
} from "@/server/queries";

export const dynamic = "force-dynamic";

type HomePageProps = {
  searchParams: Promise<{ q?: string; city?: string; all?: string }>;
};

export default async function HomePage({ searchParams }: HomePageProps) {
  const params = await searchParams;
  const query = params.q?.trim() || undefined;
  const city = params.city?.trim() || undefined;
  const showAll = params.all === "1";
  const isFiltered = Boolean(query || city);

  const [categories, serviceCounts, cities, districts, storyGroups, stats] = await Promise.all([
    getCategories(),
    getServiceCountsByCategory(),
    getCities(),
    getDistricts(),
    getFeaturedStoryGroups(),
    getPlatformStats(),
  ]);

  const salons = await searchSalons({
    query,
    city,
    featured: !showAll && !isFiltered,
    limit: showAll || isFiltered ? 24 : 8,
  });
  const tagMap = await getSalonServiceTags(salons.map((salon) => salon.id));

  // followed salons' stories come first for signed-in users
  const user = await getCurrentUser();
  const followedIds = user
    ? new Set(
        (
          await db.select({ salonId: follows.salonId }).from(follows).where(eq(follows.userId, user.id))
        ).map((row) => row.salonId),
      )
    : new Set<number>();
  const orderedStoryGroups = [...storyGroups].sort(
    (a, b) => Number(followedIds.has(b.salonId)) - Number(followedIds.has(a.salonId)),
  );

  return (
    <>
      <Hero
        cities={cities}
        serviceSuggestions={categories.map((category) => category.name)}
        defaultQuery={query}
        defaultCity={city}
      />

      <div id="stories" className="scroll-mt-20">
        <StoryRail
          groups={orderedStoryGroups.map(serializeStoryGroup)}
          subtitle={
            followedIds.size > 0
              ? "استوری سالن‌هایی که دنبال می‌کنید اول نمایش داده می‌شود"
              : "جدیدترین تخفیف‌ها و نمونه‌کارها، تا ۲۴ ساعت"
          }
        />
      </div>

      <CategorySlider categories={categories} serviceCounts={serviceCounts} />

      <PopularSalons
        salons={salons}
        tagMap={tagMap}
        isFiltered={isFiltered}
        query={query}
        city={city}
      />

      <Districts districts={districts} />

      <AppPromo
        showcaseSalon={salons[0]}
        categories={categories}
        siteUrl={process.env.NEXT_PUBLIC_SITE_URL ?? "https://zibatime.com"}
      />

      <WhyUs stats={stats} />
    </>
  );
}
