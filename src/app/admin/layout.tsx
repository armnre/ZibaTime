import type { ReactNode } from "react";
import Link from "next/link";
import { ShieldAlert, ShieldCheck } from "lucide-react";

import { AdminNav } from "@/features/admin/admin-nav";
import { getAdminContext } from "@/server/admin";

export const dynamic = "force-dynamic";

export default async function AdminLayout({ children }: { children: ReactNode }) {
  const context = await getAdminContext();

  if (!context) {
    return (
      <div className="flex min-h-[70vh] items-center justify-center bg-cream px-4">
        <div className="max-w-md rounded-3xl border border-line bg-white p-8 text-center">
          <span className="mx-auto flex size-14 items-center justify-center rounded-full bg-danger-soft text-danger">
            <ShieldAlert className="size-7" aria-hidden />
          </span>
          <h1 className="mt-4 text-lg font-bold text-ink">دسترسی محدود</h1>
          <p className="mt-2 text-[12px] leading-6 text-muted">
            پنل مدیریت زیبا تایم فقط برای حساب‌های با نقش «admin» فعال است. برای ورود از شماره مدیر استفاده کنید.
          </p>
          <Link href="/auth/login?next=%2Fadmin" className="mt-5 inline-flex h-10 items-center rounded-full bg-primary px-5 text-[13px] text-white">
            ورود مدیر
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="bg-cream py-4 lg:py-6">
      <div className="container-bt grid gap-5 lg:grid-cols-12">
        <div className="lg:col-span-3">
          <AdminNav adminName={context.user.fullName} />
        </div>
        <div className="space-y-5 lg:col-span-9">{children}</div>
      </div>
    </div>
  );
}

export function AdminDenied() {
  return (
    <div className="rounded-3xl border border-line bg-white p-8 text-center">
      <ShieldCheck className="mx-auto size-8 text-primary" aria-hidden />
      <p className="mt-2 text-[13px] text-muted">دسترسی محدود</p>
    </div>
  );
}
