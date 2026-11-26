import {
  Brush,
  Eye,
  Flower2,
  Hand,
  HeartPulse,
  Scissors,
  Sparkles,
  Syringe,
  Waves,
  type LucideIcon,
} from "lucide-react";

import { cn } from "@/lib/utils";

const ICONS: Record<string, LucideIcon> = {
  scissors: Scissors,
  sparkles: Sparkles,
  hand: Hand,
  eye: Eye,
  syringe: Syringe,
  flower: Flower2,
  waves: Waves,
  brush: Brush,
  heart: HeartPulse,
};

export function CategoryIcon({
  icon,
  className,
}: {
  icon: string;
  className?: string;
}) {
  const Icon = ICONS[icon] ?? Sparkles;
  return <Icon className={cn("size-5", className)} aria-hidden />;
}

export function CategoryIconBubble({
  icon,
  from,
  to,
  className,
  size = "md",
}: {
  icon: string;
  from?: string;
  to?: string;
  className?: string;
  size?: "sm" | "md" | "lg";
}) {
  const dimension = size === "sm" ? "size-9" : size === "lg" ? "size-14" : "size-11";
  return (
    <span
      className={cn(
        "inline-flex items-center justify-center rounded-full text-white shadow-[0_8px_20px_-12px_rgba(214,51,132,0.9)]",
        dimension,
        className,
      )}
      style={{
        backgroundImage: `linear-gradient(135deg, ${from ?? "#FBC8D8"}, ${to ?? "#D63384"})`,
      }}
    >
      <CategoryIcon icon={icon} className={size === "lg" ? "size-6" : "size-5"} />
    </span>
  );
}
