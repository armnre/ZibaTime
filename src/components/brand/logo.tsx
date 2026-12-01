import { cn } from "@/lib/utils";

type LogoProps = {
  className?: string;
  size?: number;
  withText?: boolean;
  tone?: "dark" | "light";
  tagline?: boolean;
};

/** ZibaTime mark: a lotus blooming above a time arc, on a rose-to-plum tile. */
export function LotusMark({ size = 40, className }: { size?: number; className?: string }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 100 100"
      fill="none"
      role="img"
      aria-label="زیبا تایم"
      className={cn("shrink-0 drop-shadow-[0_6px_14px_rgba(214,51,132,0.35)]", className)}
    >
      <defs>
        <linearGradient id="btg" x1="12" y1="6" x2="88" y2="96" gradientUnits="userSpaceOnUse">
          <stop offset="0" stopColor="#F0559D" />
          <stop offset=".55" stopColor="#D63384" />
          <stop offset="1" stopColor="#7E2E5C" />
        </linearGradient>
        <radialGradient id="bth" cx="30" cy="18" r="60" gradientUnits="userSpaceOnUse">
          <stop offset="0" stopColor="#fff" stopOpacity=".35" />
          <stop offset="1" stopColor="#fff" stopOpacity="0" />
        </radialGradient>
      </defs>
      <rect width="100" height="100" rx="28" fill="url(#btg)" />
      <rect width="100" height="100" rx="28" fill="url(#bth)" />
      <g transform="translate(50 52) scale(.74) translate(-50 -44)">
      <path d="M50 14C61 25 64.5 39 50 57 35.5 39 39 25 50 14Z" fill="#fff" />
      <path d="M50 57C39 52 26 48 19.5 34.5 33 31.5 45.5 40 50 57Z" fill="#fff" fillOpacity=".8" />
      <path d="M50 57C61 52 74 48 80.5 34.5 67 31.5 54.5 40 50 57Z" fill="#fff" fillOpacity=".8" />
      <path d="M30 66C40 71 60 71 70 66" stroke="#fff" strokeOpacity=".8" strokeWidth="3.4" strokeLinecap="round" fill="none" />
      </g>
      <path d="M72.4 27.6A31.7 31.7 0 1 1 27.6 27.6" stroke="#fff" strokeOpacity=".55" strokeWidth="3.2" strokeLinecap="round" fill="none" />
      <circle cx="72.4" cy="27.6" r="3.4" fill="#FFD7E7" />
    </svg>
  );
}

export function Logo({ className, size = 40, withText = true, tone = "dark", tagline }: LogoProps) {
  return (
    <span className={cn("inline-flex items-center gap-2.5", className)}>
      <LotusMark size={size} />
      {withText ? (
        <span className="flex flex-col items-start leading-none">
          <span className={cn("text-[19px] font-extrabold tracking-tight", tone === "dark" ? "text-ink" : "text-white")}>
            زیبا<span className={tone === "dark" ? "text-primary" : "text-secondary"}> تایم</span>
          </span>
          {tagline ? (
            <span className={cn("mt-1 text-[10px] font-medium", tone === "dark" ? "text-muted" : "text-white/70")}>
              زیبایی، همین حالا نوبت بگیر
            </span>
          ) : null}
        </span>
      ) : null}
    </span>
  );
}
