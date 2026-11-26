import type { Metadata } from "next";
import { Suspense } from "react";
import { redirect } from "next/navigation";
import { ShieldCheck } from "lucide-react";

import { LotusMark } from "@/components/brand/logo";
import { Skeleton } from "@/components/ui/skeleton";
import { LoginForm } from "@/features/auth/login-form";
import { getCurrentUser } from "@/server/auth/session";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "ورود و ثبت‌نام",
  description: "ورود به زیبا تایم با شماره موبایل و کد یک‌بارمصرف",
  robots: { index: false, follow: false },
};

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ next?: string }>;
}) {
  const params = await searchParams;
  const user = await getCurrentUser();
  if (user) redirect(params.next && params.next.startsWith("/") ? params.next : "/account");

  return (
    <div className="flex min-h-[80vh] items-center justify-center bg-cream px-4 py-12">
      <div className="flex w-full max-w-md flex-col items-center gap-5">
        <div className="flex flex-col items-center gap-2 text-center">
          <LotusMark size={56} />
          <p className="text-base font-bold text-primary">زیبا تایم</p>
          <p className="text-[12px] text-muted">زیبایی، همین حالا نوبت بگیر</p>
        </div>

        <Suspense fallback={<Skeleton className="h-80 w-full max-w-md rounded-3xl" />}>
          <LoginForm />
        </Suspense>

        <p className="flex items-center gap-1.5 text-[11px] text-muted">
          <ShieldCheck className="size-3.5 text-primary" aria-hidden />
          ورود شما به معنای پذیرش قوانین و حریم خصوصی زیبا تایم است.
        </p>
      </div>
    </div>
  );
}
