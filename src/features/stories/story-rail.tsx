"use client";

import { useState } from "react";
import { Radio } from "lucide-react";

import { StoryRing } from "@/components/ui/story-ring";
import { StoryViewer } from "@/features/stories/story-viewer";
import type { StoryGroupView } from "@/features/stories/types";
import { toFa } from "@/lib/utils";

export function StoryRail({
  groups,
  title = "استوری کسب‌وکارها",
  subtitle = "جدیدترین تخفیف‌ها و نمونه‌کارها، تا ۲۴ ساعت",
  compact = false,
}: {
  groups: StoryGroupView[];
  title?: string;
  subtitle?: string;
  compact?: boolean;
}) {
  const [openIndex, setOpenIndex] = useState<number | null>(null);

  if (groups.length === 0) return null;

  return (
    <section className={compact ? "" : "bg-cream py-8"} aria-labelledby="stories-heading">
      <div className={compact ? "" : "container-bt"}>
        {!compact ? (
          <div className="mb-5 flex items-end justify-between gap-3">
            <div>
              <h2
                id="stories-heading"
                className="flex items-center gap-2 text-lg font-bold text-ink sm:text-xl"
              >
                <span className="flex size-8 items-center justify-center rounded-full bg-primary/10 text-primary">
                  <Radio className="size-4" aria-hidden />
                </span>
                {title}
              </h2>
              <p className="mt-1 text-xs text-muted sm:text-[13px]">{subtitle}</p>
            </div>
            <span className="rounded-full bg-white px-3 py-1 text-[11px] text-primary shadow-sm">
              {toFa(groups.length)} کسب‌وکار فعال
            </span>
          </div>
        ) : null}

        <div className="no-scrollbar -mx-1 flex gap-3 overflow-x-auto px-1 pb-2">
          {groups.map((group, index) => (
            <StoryRing
              key={group.salonId}
              image={group.salonAvatar}
              label={group.salonName}
              hint={`${toFa(group.stories.length)} استوری`}
              onClick={() => setOpenIndex(index)}
            />
          ))}
        </div>
      </div>

      {openIndex !== null ? (
        <StoryViewer
          groups={groups}
          startGroupIndex={openIndex}
          onClose={() => setOpenIndex(null)}
        />
      ) : null}
    </section>
  );
}
