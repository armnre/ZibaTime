"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { ChevronLeft, ChevronRight, Clock3, X } from "lucide-react";
import { AnimatePresence, motion } from "framer-motion";

import type { StoryGroupView } from "@/features/stories/types";
import { cn, remainingTimeFa, STORY_CATEGORY_LABELS } from "@/lib/utils";

const STORY_DURATION = 5000;

export function StoryViewer({
  groups,
  startGroupIndex,
  onClose,
}: {
  groups: StoryGroupView[];
  startGroupIndex: number;
  onClose: () => void;
}) {
  const [groupIndex, setGroupIndex] = useState(startGroupIndex);
  const [storyIndex, setStoryIndex] = useState(0);
  const [paused, setPaused] = useState(false);
  const [progress, setProgress] = useState(0);
  const frame = useRef<number | null>(null);

  const group = groups[groupIndex];
  const story = group?.stories[storyIndex];

  const goNext = useCallback(() => {
    setProgress(0);
    setStoryIndex((currentStory) => {
      const currentGroup = groups[groupIndex];
      if (!currentGroup) return currentStory;
      if (currentStory + 1 < currentGroup.stories.length) return currentStory + 1;
      if (groupIndex + 1 < groups.length) {
        setGroupIndex(groupIndex + 1);
        return 0;
      }
      onClose();
      return currentStory;
    });
  }, [groupIndex, groups, onClose]);

  const goPrev = useCallback(() => {
    setProgress(0);
    setStoryIndex((currentStory) => {
      if (currentStory > 0) return currentStory - 1;
      if (groupIndex > 0) {
        const prevGroup = groups[groupIndex - 1];
        setGroupIndex(groupIndex - 1);
        return Math.max(0, prevGroup.stories.length - 1);
      }
      return 0;
    });
  }, [groupIndex, groups]);

  // linear progress driven by requestAnimationFrame
  useEffect(() => {
    if (!story || paused) return;
    let start: number | null = null;
    const tick = (timestamp: number) => {
      if (start === null) start = timestamp;
      const elapsed = timestamp - start;
      const ratio = Math.min(1, elapsed / STORY_DURATION);
      setProgress(ratio);
      if (ratio >= 1) {
        goNext();
        return;
      }
      frame.current = requestAnimationFrame(tick);
    };
    frame.current = requestAnimationFrame(tick);
    return () => {
      if (frame.current) cancelAnimationFrame(frame.current);
    };
  }, [goNext, paused, story, storyIndex, groupIndex]);

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") onClose();
      if (event.key === "ArrowLeft") goNext();
      if (event.key === "ArrowRight") goPrev();
      if (event.key === " ") setPaused((value) => !value);
    };
    window.addEventListener("keydown", onKey);
    document.body.style.overflow = "hidden";
    return () => {
      window.removeEventListener("keydown", onKey);
      document.body.style.overflow = "";
    };
  }, [goNext, goPrev, onClose]);

  const expiresLabel = useMemo(
    () => (story ? remainingTimeFa(new Date(story.expiresAt)) : ""),
    [story],
  );

  if (!group || !story) return null;

  return (
    <AnimatePresence>
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        className="fixed inset-0 z-[100] flex items-center justify-center bg-[#1f1f1f]/95 backdrop-blur-sm"
        role="dialog"
        aria-modal="true"
        aria-label={`استوری ${group.salonName}`}
      >
        <button
          type="button"
          onClick={onClose}
          className="absolute left-4 top-4 z-20 flex size-10 items-center justify-center rounded-full bg-white/10 text-white transition-colors hover:bg-white/20"
          aria-label="بستن استوری"
        >
          <X className="size-5" />
        </button>

        <button
          type="button"
          onClick={goPrev}
          className="absolute right-4 z-20 hidden size-11 items-center justify-center rounded-full bg-white/10 text-white transition-colors hover:bg-white/20 md:flex"
          aria-label="استوری قبلی"
        >
          <ChevronRight className="size-5" />
        </button>
        <button
          type="button"
          onClick={goNext}
          className="absolute left-4 z-20 hidden size-11 items-center justify-center rounded-full bg-white/10 text-white transition-colors hover:bg-white/20 md:flex"
          aria-label="استوری بعدی"
        >
          <ChevronLeft className="size-5" />
        </button>

        <motion.div
          key={`${group.salonId}-${story.id}`}
          initial={{ scale: 0.97, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          transition={{ duration: 0.25 }}
          className="relative h-full max-h-[92vh] w-full max-w-[430px] overflow-hidden rounded-none bg-black sm:rounded-3xl"
          onPointerDown={() => setPaused(true)}
          onPointerUp={() => setPaused(false)}
          onPointerLeave={() => setPaused(false)}
        >
          <div className="absolute inset-x-3 top-3 z-20 flex gap-1">
            {group.stories.map((item, index) => (
              <span key={item.id} className="h-[3px] flex-1 overflow-hidden rounded-full bg-white/30">
                <span
                  className="block h-full origin-right rounded-full bg-white transition-[width]"
                  style={{
                    width:
                      index < storyIndex
                        ? "100%"
                        : index === storyIndex
                          ? `${progress * 100}%`
                          : "0%",
                  }}
                />
              </span>
            ))}
          </div>

          <div className="absolute inset-x-3 top-8 z-20 flex items-center gap-3 pt-2">
            <span className="story-ring flex size-11 items-center justify-center rounded-full p-[2px]">
              <span className="relative size-full overflow-hidden rounded-full border border-white/60">
                <Image
                  src={group.salonAvatar}
                  alt={group.salonName}
                  fill
                  sizes="44px"
                  className="object-cover"
                />
              </span>
            </span>
            <div className="flex-1">
              <Link
                href={`/${group.salonSlug}`}
                className="text-sm font-medium text-white hover:text-secondary"
              >
                {group.salonName}
              </Link>
              <p className="flex items-center gap-1 text-[11px] text-white/70">
                <Clock3 className="size-3" aria-hidden />
                {expiresLabel}
              </p>
            </div>
            <span className="rounded-full bg-white/15 px-3 py-1 text-[11px] text-white">
              {STORY_CATEGORY_LABELS[story.category] ?? "اطلاعیه"}
            </span>
          </div>

          {story.mediaType === "video" ? (
            <video
              src={story.mediaUrl}
              className="size-full object-cover"
              autoPlay
              muted
              playsInline
              loop
            />
          ) : (
            <Image
              src={story.mediaUrl}
              alt={story.caption ?? group.salonName}
              fill
              sizes="430px"
              className="object-cover"
              priority
            />
          )}

          <div className="absolute inset-x-0 bottom-0 z-10 bg-gradient-to-t from-black/85 via-black/40 to-transparent p-5 pt-16">
            {story.caption ? (
              <p className="mb-3 text-sm leading-6 text-white">{story.caption}</p>
            ) : null}
            <Link
              href={story.ctaHref ?? `/${group.salonSlug}`}
              className="inline-flex h-10 items-center justify-center rounded-full bg-primary px-6 text-[13px] font-medium text-white transition-colors hover:bg-primary-hover"
            >
              {story.ctaLabel ?? "مشاهده صفحه سالن"}
            </Link>
          </div>

          {/* tap zones — RTL: right = previous, left = next */}
          <button
            type="button"
            onClick={goPrev}
            className={cn("absolute inset-y-0 right-0 z-10 w-1/3 cursor-pointer")}
            aria-label="استوری قبلی"
          />
          <button
            type="button"
            onClick={goNext}
            className={cn("absolute inset-y-0 left-0 z-10 w-1/3 cursor-pointer")}
            aria-label="استوری بعدی"
          />
        </motion.div>
      </motion.div>
    </AnimatePresence>
  );
}
