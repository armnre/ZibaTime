import type { ReactNode } from "react";

import { cn } from "@/lib/utils";

type BadgeTone = "primary" | "success" | "warning" | "info" | "danger" | "neutral";

const toneClasses: Record<BadgeTone, string> = {
  primary: "bg-secondary-soft text-primary",
  success: "bg-success-soft text-success",
  warning: "bg-warning-soft text-warning",
  info: "bg-info-soft text-info",
  danger: "bg-danger-soft text-danger",
  neutral: "bg-cream text-accent border border-line",
};

export function Badge({
  children,
  tone = "primary",
  className,
  icon,
}: {
  children: ReactNode;
  tone?: BadgeTone;
  className?: string;
  icon?: ReactNode;
}) {
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1 rounded-full px-3 py-1 text-[11px] font-medium",
        toneClasses[tone],
        className,
      )}
    >
      {icon}
      {children}
    </span>
  );
}

export function Chip({ children, className }: { children: ReactNode; className?: string }) {
  return (
    <span
      className={cn(
        "inline-flex items-center rounded-lg bg-cream px-2.5 py-1 text-[11px] text-accent",
        className,
      )}
    >
      {children}
    </span>
  );
}
