"use client";

import { useEffect, useMemo, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { ArrowRight, KeyRound, Loader2, Smartphone, UserRound } from "lucide-react";

import { Button } from "@/components/ui/button";
import { toast } from "@/components/ui/toast";
import { useSession, type SessionUser } from "@/features/auth/session-store";
import { toFa } from "@/lib/utils";

type Step = "phone" | "code" | "profile";

export function LoginForm() {
  const router = useRouter();
  const params = useSearchParams();
  const nextUrl = params.get("next") || "/";
  const setUser = useSession((state) => state.setUser);
  const loadSession = useSession((state) => state.load);

  const [step, setStep] = useState<Step>("phone");
  const [phone, setPhone] = useState("");
  const [code, setCode] = useState("");
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [devCode, setDevCode] = useState<string | null>(null);
  const [seconds, setSeconds] = useState(0);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (seconds <= 0) return;
    const timer = window.setInterval(() => setSeconds((value) => Math.max(0, value - 1)), 1000);
    return () => window.clearInterval(timer);
  }, [seconds]);

  const canResend = useMemo(() => seconds === 0, [seconds]);

  const requestCode = async () => {
    setLoading(true);
    setError(null);
    try {
      const response = await fetch("/api/auth/request-otp", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ phone }),
      });
      const json = (await response.json()) as {
        ok?: boolean;
        error?: string;
        devCode?: string;
        expiresInSeconds?: number;
        phone?: string;
      };

      if (!response.ok || !json.ok) {
        setError(json.error ?? "ارسال کد ناموفق بود");
        return;
      }

      if (json.phone) setPhone(json.phone);
      setDevCode(json.devCode ?? null);
      setSeconds(json.expiresInSeconds ?? 120);
      setStep("code");
      toast({
        tone: "success",
        title: "کد تأیید ارسال شد",
        description: json.devCode
          ? `حالت توسعه: کد شما ${toFa(json.devCode)} است.`
          : "کد پیامک‌شده را وارد کنید.",
      });
    } catch {
      setError("ارتباط با سرور برقرار نشد");
    } finally {
      setLoading(false);
    }
  };

  const verifyCode = async () => {
    setLoading(true);
    setError(null);
    try {
      const response = await fetch("/api/auth/verify-otp", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ phone, code }),
      });
      const json = (await response.json()) as {
        ok?: boolean;
        error?: string;
        isNewUser?: boolean;
        user?: SessionUser;
      };

      if (!response.ok || !json.ok || !json.user) {
        setError(json.error ?? "کد تأیید نامعتبر است");
        return;
      }

      setUser(json.user);
      await loadSession();

      if (json.isNewUser || json.user.fullName === "کاربر زیبا تایم") {
        toast({ tone: "success", title: "خوش آمدید! لطفاً پروفایل خود را کامل کنید" });
        router.replace(`/auth/complete-profile?next=${encodeURIComponent(nextUrl)}`);
        router.refresh();
        return;
      }

      toast({ tone: "success", title: `${json.user.fullName} عزیز، خوش آمدید` });
      router.replace(nextUrl);
      router.refresh();
    } catch {
      setError("ارتباط با سرور برقرار نشد");
    } finally {
      setLoading(false);
    }
  };

  const saveProfile = async () => {
    setLoading(true);
    setError(null);
    try {
      const response = await fetch("/api/auth/me", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ fullName, email }),
      });
      const json = (await response.json()) as { ok?: boolean; error?: string; user?: SessionUser };
      if (!response.ok || !json.ok) {
        setError(json.error ?? "ثبت پروفایل ناموفق بود");
        return;
      }
      if (json.user) setUser(json.user);
      toast({ tone: "success", title: "پروفایل شما ذخیره شد" });
      router.replace(nextUrl);
      router.refresh();
    } catch {
      setError("ارتباط با سرور برقرار نشد");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="w-full max-w-md rounded-3xl border border-line bg-white p-7 shadow-[0_24px_60px_-40px_rgba(152,77,110,0.8)]">
      <h1 className="text-lg font-bold text-ink">
        {step === "phone"
          ? "ورود / ثبت‌نام"
          : step === "code"
            ? "کد تأیید را وارد کنید"
            : "تکمیل پروفایل"}
      </h1>
      <p className="mt-2 text-[12px] leading-6 text-muted">
        {step === "phone"
          ? "شماره موبایل خود را وارد کنید تا کد ورود برایتان پیامک شود."
          : step === "code"
            ? `کد ۵ رقمی ارسال‌شده به ${toFa(phone)} را وارد کنید.`
            : "برای رزرو نوبت، نام خود را وارد کنید."}
      </p>

      {error ? (
        <p className="mt-4 rounded-xl bg-danger-soft px-4 py-2 text-[12px] text-danger">{error}</p>
      ) : null}

      {step === "phone" ? (
        <form
          className="mt-5 space-y-4"
          onSubmit={(event) => {
            event.preventDefault();
            void requestCode();
          }}
        >
          <label className="flex h-12 items-center gap-2 rounded-2xl border border-line px-4 focus-within:border-primary">
            <Smartphone className="size-4 text-primary" aria-hidden />
            <span className="sr-only">شماره موبایل</span>
            <input
              value={phone}
              onChange={(event) => setPhone(event.target.value)}
              inputMode="tel"
              autoComplete="tel"
              placeholder="۰۹۱۲۳۴۵۶۷۸۹"
              dir="ltr"
              className="h-full w-full bg-transparent text-left text-sm text-ink outline-none placeholder:text-muted/70"
              required
            />
          </label>
          <Button type="submit" fullWidth loading={loading} size="lg">
            دریافت کد تأیید
          </Button>
        </form>
      ) : null}

      {step === "code" ? (
        <form
          className="mt-5 space-y-4"
          onSubmit={(event) => {
            event.preventDefault();
            void verifyCode();
          }}
        >
          {devCode ? (
            <p className="rounded-xl bg-info-soft px-4 py-2 text-[12px] text-info">
              حالت توسعه (بدون پیامک واقعی): کد شما <b dir="ltr">{devCode}</b> است.
            </p>
          ) : null}
          <label className="flex h-12 items-center gap-2 rounded-2xl border border-line px-4 focus-within:border-primary">
            <KeyRound className="size-4 text-primary" aria-hidden />
            <span className="sr-only">کد تأیید</span>
            <input
              value={code}
              onChange={(event) => setCode(event.target.value.replace(/\D/g, "").slice(0, 5))}
              inputMode="numeric"
              placeholder="- - - - -"
              dir="ltr"
              className="h-full w-full bg-transparent text-center text-lg tracking-[0.5em] text-ink outline-none"
              required
            />
          </label>

          <div className="flex items-center justify-between text-[12px] text-muted">
            <span>{seconds > 0 ? `اعتبار کد: ${toFa(seconds)} ثانیه` : "کد منقضی شد"}</span>
            <button
              type="button"
              disabled={!canResend || loading}
              onClick={() => void requestCode()}
              className="text-primary transition-colors hover:text-primary-hover disabled:opacity-50"
            >
              ارسال دوباره
            </button>
          </div>

          <Button type="submit" fullWidth loading={loading} size="lg">
            تأیید و ورود
          </Button>
          <button
            type="button"
            onClick={() => {
              setStep("phone");
              setCode("");
              setError(null);
            }}
            className="flex w-full items-center justify-center gap-1 text-[12px] text-muted hover:text-primary"
          >
            <ArrowRight className="size-3.5" aria-hidden />
            تغییر شماره موبایل
          </button>
        </form>
      ) : null}

      {step === "profile" ? (
        <form
          className="mt-5 space-y-4"
          onSubmit={(event) => {
            event.preventDefault();
            void saveProfile();
          }}
        >
          <label className="flex h-12 items-center gap-2 rounded-2xl border border-line px-4 focus-within:border-primary">
            <UserRound className="size-4 text-primary" aria-hidden />
            <span className="sr-only">نام و نام خانوادگی</span>
            <input
              value={fullName}
              onChange={(event) => setFullName(event.target.value)}
              placeholder="نام و نام خانوادگی"
              className="h-full w-full bg-transparent text-sm text-ink outline-none"
              required
              minLength={3}
            />
          </label>
          <label className="flex h-12 items-center gap-2 rounded-2xl border border-line px-4 focus-within:border-primary">
            <span className="text-[11px] text-muted">ایمیل (اختیاری)</span>
            <input
              value={email}
              onChange={(event) => setEmail(event.target.value)}
              type="email"
              dir="ltr"
              placeholder="you@example.com"
              className="h-full w-full bg-transparent text-left text-sm text-ink outline-none"
            />
          </label>
          <Button type="submit" fullWidth loading={loading} size="lg">
            ذخیره و ادامه
          </Button>
        </form>
      ) : null}

      {loading ? (
        <p className="mt-4 flex items-center justify-center gap-2 text-[11px] text-muted">
          <Loader2 className="size-3 animate-spin" aria-hidden />
          در حال پردازش...
        </p>
      ) : null}
    </div>
  );
}
