"use client";

import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { Mail, UserRound } from "lucide-react";

import { Button } from "@/components/ui/button";
import { toast } from "@/components/ui/toast";
import { useSession, type SessionUser } from "@/features/auth/session-store";

export function ProfileForm({
  initial,
  nextUrl = "/account",
  submitLabel = "ذخیره و ادامه",
  compact = false,
}: {
  initial: { fullName: string; email: string | null; avatarUrl?: string | null };
  nextUrl?: string;
  submitLabel?: string;
  compact?: boolean;
}) {
  const router = useRouter();
  const setUser = useSession((state) => state.setUser);
  const [fullName, setFullName] = useState(initial.fullName === "کاربر زیبا تایم" ? "" : initial.fullName);
  const [email, setEmail] = useState(initial.email ?? "");
  const [avatarUrl, setAvatarUrl] = useState(initial.avatarUrl ?? "");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    setLoading(true);
    setError(null);
    try {
      const response = await fetch("/api/auth/profile", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ fullName, email, avatarUrl }),
      });
      const json = (await response.json()) as { ok?: boolean; error?: string; user?: SessionUser };
      if (!response.ok || !json.ok) {
        setError(json.error ?? "ذخیره پروفایل ناموفق بود");
        return;
      }
      if (json.user) setUser(json.user);
      toast({ tone: "success", title: "پروفایل شما ذخیره شد" });
      if (!compact) router.replace(nextUrl);
      router.refresh();
    } catch {
      setError("ارتباط با سرور برقرار نشد");
    } finally {
      setLoading(false);
    }
  };

  return (
    <form onSubmit={submit} className="space-y-4">
      {error ? <p className="rounded-xl bg-danger-soft px-4 py-2 text-[12px] text-danger">{error}</p> : null}
      <label className="flex h-12 items-center gap-2 rounded-2xl border border-line px-4 focus-within:border-primary">
        <UserRound className="size-4 text-primary" aria-hidden />
        <span className="sr-only">نام و نام خانوادگی</span>
        <input value={fullName} onChange={(e) => setFullName(e.target.value)} placeholder="نام و نام خانوادگی" required minLength={3} className="h-full w-full bg-transparent text-sm text-ink outline-none" />
      </label>
      <label className="flex h-12 items-center gap-2 rounded-2xl border border-line px-4 focus-within:border-primary">
        <Mail className="size-4 text-primary" aria-hidden />
        <span className="sr-only">ایمیل</span>
        <input value={email} onChange={(e) => setEmail(e.target.value)} type="email" dir="ltr" placeholder="ایمیل (اختیاری)" className="h-full w-full bg-transparent text-left text-sm text-ink outline-none" />
      </label>
      {compact ? (
        <label className="flex h-12 items-center gap-2 rounded-2xl border border-line px-4 focus-within:border-primary">
          <span className="text-[11px] text-muted">آواتار</span>
          <input value={avatarUrl} onChange={(e) => setAvatarUrl(e.target.value)} dir="ltr" placeholder="/images/staff/staff-1.jpg" className="h-full w-full bg-transparent text-left text-sm text-ink outline-none" />
        </label>
      ) : null}
      <Button type="submit" fullWidth={!compact} loading={loading} size={compact ? "md" : "lg"}>
        {submitLabel}
      </Button>
    </form>
  );
}
