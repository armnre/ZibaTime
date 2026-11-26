import Link from "next/link";
import type { ReactNode } from "react";
import { motion } from "framer-motion";

import { cn, toFa } from "@/lib/utils";

/** Consistent designed empty state used by every list in the app. */
export function EmptyState({
  icon,
  title,
  description,
  action,
  className,
}: {
  icon: ReactNode;
  title: string;
  description?: string;
  action?: { href: string; label: string };
  className?: string;
}) {
  return (
    <div
      className={cn(
        "flex flex-col items-center gap-2 rounded-2xl border border-dashed border-secondary bg-cream px-6 py-10 text-center",
        className,
      )}
    >
      <span className="flex size-12 items-center justify-center rounded-full bg-secondary-soft text-primary">
        {icon}
      </span>
      <p className="text-[13px] font-medium text-ink">{title}</p>
      {description ? <p className="max-w-sm text-[12px] leading-6 text-muted">{description}</p> : null}
      {action ? (
        <Link
          href={action.href}
          className="mt-1 inline-flex h-9 items-center rounded-full bg-primary px-4 text-[12px] text-white transition-colors hover:bg-primary-hover"
        >
          {action.label}
        </Link>
      ) : null}
    </div>
  );
}

/** Branded content panel shared by account / business / admin. */
export function Panel({
  title,
  description,
  icon,
  action,
  children,
  id,
  className,
}: {
  title: string;
  description?: string;
  icon?: ReactNode;
  action?: ReactNode;
  children: ReactNode;
  id?: string;
  className?: string;
}) {
  return (
    <motion.section
      id={id}
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.25 }}
      className={cn("rounded-3xl border border-line bg-white p-5 sm:p-6", className)}
    >
      <div className="mb-4 flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 className="flex items-center gap-2 text-base font-bold text-ink">
            {icon ? (
              <span className="flex size-8 items-center justify-center rounded-full bg-secondary-soft text-primary">
                {icon}
              </span>
            ) : null}
            {title}
          </h2>
          {description ? <p className="mt-1 text-[11px] leading-6 text-muted">{description}</p> : null}
        </div>
        {action}
      </div>
      {children}
    </motion.section>
  );
}

export function StatCard({
  label,
  value,
  hint,
  icon,
  tone = "default",
}: {
  label: string;
  value: string;
  hint?: string;
  icon: ReactNode;
  tone?: "default" | "primary";
}) {
  return (
    <div
      className={cn(
        "rounded-2xl p-4",
        tone === "primary" ? "bg-primary text-white" : "border border-line bg-white",
      )}
    >
      <div className="flex items-center justify-between">
        <p className={cn("text-[11px]", tone === "primary" ? "text-white/80" : "text-muted")}>{label}</p>
        <span className={tone === "primary" ? "text-white/80" : "text-primary"}>{icon}</span>
      </div>
      <p className="mt-2 text-lg font-bold">{value}</p>
      {hint ? (
        <p className={cn("text-[10px]", tone === "primary" ? "text-white/70" : "text-muted")}>{hint}</p>
      ) : null}
    </div>
  );
}

export function PaginationBar({
  page,
  pageCount,
  buildHref,
  label = "صفحه‌بندی",
}: {
  page: number;
  pageCount: number;
  buildHref: (page: number) => string;
  label?: string;
}) {
  if (pageCount <= 1) return null;
  return (
    <nav className="mt-5 flex flex-wrap items-center justify-center gap-2" aria-label={label}>
      {page > 1 ? (
        <Link
          href={buildHref(page - 1)}
          className="inline-flex h-9 items-center rounded-full border border-line bg-white px-4 text-[12px] text-ink hover:border-primary hover:text-primary"
        >
          قبلی
        </Link>
      ) : null}
      {Array.from({ length: pageCount }).map((_, index) => {
        const target = index + 1;
        return (
          <Link
            key={target}
            href={buildHref(target)}
            aria-current={target === page ? "page" : undefined}
            className={cn(
              "inline-flex size-9 items-center justify-center rounded-full text-[12px]",
              target === page
                ? "bg-primary font-medium text-white"
                : "border border-line bg-white text-ink hover:border-primary hover:text-primary",
            )}
          >
            {toFa(target)}
          </Link>
        );
      })}
      {page < pageCount ? (
        <Link
          href={buildHref(page + 1)}
          className="inline-flex h-9 items-center rounded-full border border-line bg-white px-4 text-[12px] text-ink hover:border-primary hover:text-primary"
        >
          بعدی
        </Link>
      ) : null}
    </nav>
  );
}
