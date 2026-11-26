type IconProps = { className?: string };

export function InstagramIcon({ className }: IconProps) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" className={className} aria-hidden>
      <rect x="3" y="3" width="18" height="18" rx="5" />
      <circle cx="12" cy="12" r="4" />
      <circle cx="17.2" cy="6.8" r="1" fill="currentColor" stroke="none" />
    </svg>
  );
}

export function TelegramIcon({ className }: IconProps) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" className={className} aria-hidden>
      <path d="M21 4.5 2.9 11.4c-.8.3-.8 1.4 0 1.7l4.4 1.4 1.7 5c.3.8 1.3 1 1.8.3l2.3-2.8 4.4 3.2c.6.5 1.5.1 1.7-.6L22.4 5.6c.2-.8-.6-1.4-1.4-1.1Z" />
      <path d="m7.3 14.5 9.9-7.2-7.6 8.6" />
    </svg>
  );
}

export function TwitterIcon({ className }: IconProps) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" className={className} aria-hidden>
      <path d="m4 4 7.2 9.3L4.4 20" />
      <path d="M20 20l-7.4-9.6L19.4 4" />
      <path d="M4 4h3.4l12.6 16h-3.4" />
    </svg>
  );
}

export function LinkedinIcon({ className }: IconProps) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" className={className} aria-hidden>
      <rect x="3" y="3" width="18" height="18" rx="4" />
      <path d="M7.5 10.5V17" />
      <circle cx="7.5" cy="7.4" r="1" fill="currentColor" stroke="none" />
      <path d="M11.5 17v-3.6a2.2 2.2 0 0 1 4.4 0V17" />
      <path d="M11.5 10.5V17" />
    </svg>
  );
}
