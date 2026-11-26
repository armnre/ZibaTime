import type { Metadata } from "next";
import { redirect } from "next/navigation";

import { LotusMark } from "@/components/brand/logo";
import { ProfileForm } from "@/features/auth/profile-form";
import { getCurrentUser } from "@/server/auth/session";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "تکمیل پروفایل", robots: { index: false, follow: false } };

export default async function CompleteProfilePage({ searchParams }: { searchParams: Promise<{ next?: string }> }) {
  const params = await searchParams;
  const user = await getCurrentUser();
  const next = params.next && params.next.startsWith("/") ? params.next : "/account";
  if (!user) redirect(`/auth/login?next=${encodeURIComponent(`/auth/complete-profile?next=${next}`)}`);

  return (
    <div className="flex min-h-[80vh] items-center justify-center bg-cream px-4 py-12">
      <div className="w-full max-w-md rounded-3xl border border-line bg-white p-7 shadow-[0_24px_60px_-40px_rgba(152,77,110,0.8)]">
        <div className="mb-5 flex flex-col items-center gap-2 text-center">
          <LotusMark size={48} />
          <h1 className="text-lg font-bold text-ink">خوش آمدید! پروفایل خود را کامل کنید</h1>
          <p className="text-[12px] leading-6 text-muted">
            نام شما در رزروها و نظرات نمایش داده می‌شود. ایمیل برای ارسال رسید پرداخت اختیاری است.
          </p>
        </div>
        <ProfileForm initial={{ fullName: user.fullName, email: user.email }} nextUrl={next} />
      </div>
    </div>
  );
}
