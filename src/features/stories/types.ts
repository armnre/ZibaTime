import type { SalonStoryGroup } from "@/server/queries";
import type { Story } from "@/db/schema";

export type StoryItem = {
  id: number;
  mediaUrl: string;
  mediaType: "image" | "video";
  caption: string | null;
  category: string;
  ctaLabel: string | null;
  ctaHref: string | null;
  createdAt: string;
  expiresAt: string;
};

export type StoryGroupView = {
  salonId: number;
  salonSlug: string;
  salonName: string;
  salonAvatar: string;
  stories: StoryItem[];
};

export function serializeStory(story: Story): StoryItem {
  return {
    id: story.id,
    mediaUrl: story.mediaUrl,
    mediaType: story.mediaType,
    caption: story.caption,
    category: story.category,
    ctaLabel: story.ctaLabel,
    ctaHref: story.ctaHref,
    createdAt: story.createdAt.toISOString(),
    expiresAt: story.expiresAt.toISOString(),
  };
}

export function serializeStoryGroup(group: SalonStoryGroup): StoryGroupView {
  return {
    salonId: group.salonId,
    salonSlug: group.salonSlug,
    salonName: group.salonName,
    salonAvatar: group.salonAvatar,
    stories: group.stories.map(serializeStory),
  };
}
