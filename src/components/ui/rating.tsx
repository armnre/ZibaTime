import { Star } from "lucide-react";

import { cn, toFa } from "@/lib/utils";

export function RatingStars({
  value,
  count,
  size = "sm",
  className,
  showValue = true,
}: {
  value: number;
  count?: number;
  size?: "sm" | "md";
  className?: string;
  showValue?: boolean;
}) {
  const rounded = Math.round(value);
  const starSize = size === "sm" ? "size-3.5" : "size-4";

  return (
    <div className={cn("flex items-center gap-1", className)}>
      <div className="flex items-center gap-0.5" aria-hidden>
        {Array.from({ length: 5 }).map((_, index) => (
          <Star
            key={index}
            className={cn(
              starSize,
              index < rounded ? "fill-[#F5B301] text-[#F5B301]" : "fill-line text-line",
            )}
          />
        ))}
      </div>
      {showValue ? (
        <span className="text-xs font-medium text-ink">{toFa(value.toFixed(1))}</span>
      ) : null}
      {typeof count === "number" ? (
        <span className="text-[11px] text-muted">({toFa(count)} نظر)</span>
      ) : null}
      <span className="sr-only">
        امتیاز {toFa(value.toFixed(1))} از ۵{typeof count === "number" ? ` از ${toFa(count)} نظر` : ""}
      </span>
    </div>
  );
}
