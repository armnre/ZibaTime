import { cn } from "@/lib/utils";

type LogoProps = {
  className?: string;
  size?: number;
  withText?: boolean;
  tone?: "dark" | "light";
  tagline?: boolean;
};

export function LotusMark({ size = 40, className }: { size?: number; className?: string }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 100 100"
      fill="none"
      role="img"
      aria-label="زیبا تایم"
      className={className}
    >
      <defs>
        <linearGradient id="btPetalDark" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#9C2D63" />
          <stop offset="100%" stopColor="#D63384" />
        </linearGradient>
        <linearGradient id="btPetalLight" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#F58FB8" />
          <stop offset="100%" stopColor="#D63384" />
        </linearGradient>
        <linearGradient id="btPetalSoft" x1="0" y1="1" x2="1" y2="0">
          <stop offset="0%" stopColor="#EE7FAC" />
          <stop offset="100%" stopColor="#B93A78" />
        </linearGradient>
      </defs>

      {/* outer left petal */}
      <path
        d="M12 46c14-9 30-6 39 6-9 13-26 19-39 12-6-3-6-14 0-18z"
        fill="url(#btPetalLight)"
        transform="rotate(-12 34 55)"
      />
      {/* outer right petal */}
      <path
        d="M88 46c-14-9-30-6-39 6 9 13 26 19 39 12 6-3 6-14 0-18z"
        fill="url(#btPetalLight)"
        transform="rotate(12 66 55)"
      />
      {/* center tall petal */}
      <path
        d="M50 8c11 12 17 25 15 38-1 9-7 15-15 20-8-5-14-11-15-20-2-13 4-26 15-38z"
        fill="url(#btPetalDark)"
      />
      {/* inner face-shaped petal (silhouette) */}
      <path
        d="M56 24c8 10 11 21 8 31-3 9-11 14-20 17 3-11 6-19 6-27 0-8-2-14 6-21z"
        fill="#ffffff"
      />
      <path
        d="M57 28c6 9 8 19 5 27-2 7-8 12-15 15 2-9 5-16 5-23 0-7-1-13 5-19z"
        fill="url(#btPetalSoft)"
      />
      {/* bottom sweeping petal */}
      <path
        d="M50 70c12-8 26-9 34-3 7 5 5 15-3 19-13 6-26 1-31-9-1-3-1-5 0-7z"
        fill="url(#btPetalSoft)"
      />
      <path
        d="M50 70c-9 8-11 18-6 24 4-5 7-11 9-16 0-3 0-6-3-8z"
        fill="url(#btPetalDark)"
      />
    </svg>
  );
}

export function Logo({ className, size = 40, withText = true, tone = "dark", tagline }: LogoProps) {
  return (
    <span className={cn("inline-flex items-center gap-2", className)}>
      {withText ? (
        <span className="flex flex-col items-start leading-tight">
          <span
            className={cn(
              "text-lg font-bold tracking-tight",
              tone === "dark" ? "text-ink" : "text-white",
            )}
          >
            زیبا تایم
          </span>
          {tagline ? (
            <span
              className={cn(
                "text-[10px]",
                tone === "dark" ? "text-muted" : "text-white/70",
              )}
            >
              زیبایی، همین حالا نوبت بگیر
            </span>
          ) : null}
        </span>
      ) : null}
      <LotusMark size={size} />
    </span>
  );
}
