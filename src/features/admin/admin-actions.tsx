"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Check, ShieldCheck, X } from "lucide-react";

import { Button } from "@/components/ui/button";
import { toast } from "@/components/ui/toast";
import { cn } from "@/lib/utils";

type ApiResult = { ok?: boolean; error?: string; before?: unknown; after?: unknown };

/** Generic admin mutation button: calls `endpoint` with the given body and refreshes. */
export function AdminActionButton({
  endpoint,
  body,
  label,
  method = "PATCH",
  variant = "primary",
  confirmLabel,
  disabled,
  size = "sm",
}: {
  endpoint: string;
  body: Record<string, unknown>;
  label: string;
  method?: "PATCH" | "POST";
  variant?: "primary" | "secondary" | "outline" | "danger" | "soft";
  confirmLabel?: string;
  disabled?: boolean;
  size?: "sm" | "md";
}) {
  const router = useRouter();
  const [loading, setLoading] = useState(false);
  const [confirming, setConfirming] = useState(false);
  const [, startTransition] = useTransition();

  const run = async () => {
    setLoading(true);
    try {
      const response = await fetch(endpoint, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });
      const json = (await response.json()) as ApiResult;
      if (!response.ok || !json.ok) {
        toast({ tone: "error", title: json.error ?? "عملیات ناموفق بود" });
        return;
      }
      toast({ tone: "success", title: confirmLabel ?? label });
      setConfirming(false);
      startTransition(() => router.refresh());
    } catch {
      toast({ tone: "error", title: "ارتباط با سرور برقرار نشد" });
    } finally {
      setLoading(false);
    }
  };

  const tone: Record<string, string> = {
    primary: "bg-primary text-white hover:bg-primary-hover",
    secondary: "bg-secondary-soft text-primary hover:bg-secondary",
    outline: "border border-line text-ink hover:border-primary hover:text-primary",
    soft: "bg-cream text-accent hover:border-primary",
    danger: "border border-danger/40 text-danger hover:bg-danger-soft",
  };

  return (
    <span className="inline-flex items-center gap-1">
      {confirming ? (
        <>
          <button
            type="button"
            onClick={() => void run()}
            disabled={loading}
            className="inline-flex h-8 items-center gap-1 rounded-full bg-primary px-3 text-[11px] text-white disabled:opacity-60"
          >
            <Check className="size-3" aria-hidden />
            تأیید
          </button>
          <button
            type="button"
            onClick={() => setConfirming(false)}
            className="inline-flex size-8 items-center justify-center rounded-full border border-line text-muted hover:text-primary"
            aria-label="انصراف"
          >
            <X className="size-3.5" />
          </button>
        </>
      ) : (
        <button
          type="button"
          onClick={() => (confirmLabel ? setConfirming(true) : void run())}
          disabled={disabled || loading}
          className={cn(
            "inline-flex h-8 items-center gap-1 rounded-full px-3 text-[11px] transition-colors disabled:opacity-50",
            tone[variant],
          )}
        >
          {label}
        </button>
      )}
    </span>
  );
}

/** Role / status switcher used on the admin users table. */
export function UserRoleSelect({ userId, role }: { userId: number; role: string }) {
  const router = useRouter();
  const [value, setValue] = useState(role);
  const [loading, setLoading] = useState(false);

  return (
    <select
      value={value}
      disabled={loading}
      onChange={async (event) => {
        const next = event.target.value;
        setLoading(true);
        const response = await fetch("/api/admin/users", {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ userId, role: next }),
        });
        const json = (await response.json()) as ApiResult;
        setLoading(false);
        if (!response.ok || !json.ok) {
          toast({ tone: "error", title: json.error ?? "تغییر نقش ناموفق بود" });
          return;
        }
        setValue(next);
        toast({ tone: "success", title: "نقش کاربر تغییر کرد" });
        router.refresh();
      }}
      aria-label="تغییر نقش کاربر"
      className="h-8 rounded-full border border-line px-2 text-[11px] outline-none focus:border-primary"
    >
      <option value="customer">مشتری</option>
      <option value="business">کسب‌وکار</option>
      <option value="admin">مدیر</option>
    </select>
  );
}

export function AdminBadge({ status }: { status: string }) {
  const map: Record<string, { label: string; className: string }> = {
    active: { label: "فعال", className: "bg-success-soft text-success" },
    pending: { label: "در انتظار تأیید", className: "bg-warning-soft text-warning" },
    suspended: { label: "تعلیق‌شده", className: "bg-danger-soft text-danger" },
    paid: { label: "واریز شد", className: "bg-success-soft text-success" },
    approved: { label: "تأیید شده", className: "bg-info-soft text-info" },
    rejected: { label: "رد شد", className: "bg-danger-soft text-danger" },
    deposit_paid: { label: "بیعانه پرداخت", className: "bg-success-soft text-success" },
    completed: { label: "انجام شده", className: "bg-secondary-soft text-primary" },
    refunded: { label: "بازگشت وجه", className: "bg-info-soft text-info" },
    open: { label: "باز", className: "bg-warning-soft text-warning" },
    in_progress: { label: "در حال بررسی", className: "bg-info-soft text-info" },
    resolved: { label: "حل شد", className: "bg-success-soft text-success" },
    closed: { label: "بسته", className: "bg-cream text-muted" },
  };
  const item = map[status] ?? { label: status, className: "bg-cream text-accent" };
  return (
    <span className={cn("inline-flex rounded-full px-2.5 py-1 text-[10px] font-medium", item.className)}>
      {item.label}
    </span>
  );
}

export function AdminShieldNote() {
  return (
    <p className="flex items-center gap-1.5 text-[11px] text-muted">
      <ShieldCheck className="size-3.5 text-primary" aria-hidden />
      همه تغییرات در Audit Log ثبت می‌شود.
    </p>
  );
}
