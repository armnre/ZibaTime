import type { ReactNode } from "react";
import Link from "next/link";
import { redirect } from "next/navigation";
import { Store } from "lucide-react";
import { SupportTicketForm } from "@/features/support/ticket-form";

import { BusinessNav } from "@/features/business/business-nav";
import { getBusinessContext } from "@/server/business";

export const dynamic = "force-dynamic";

export default async function BusinessLayout({ children }: { children: ReactNode }) {
  const context = await getBusinessContext();
  if (!context) redirect("/auth/login?next=%2Fbusiness%2Fdashboard");

  if (!context.salon) {
    return (
      <div className="flex min-h-[70vh] items-center justify-center bg-cream px-4">
        <div className="max-w-md rounded-3xl border border-line bg-white p-8 text-center">
          <Store className="mx-auto size-10 text-primary" aria-hidden />
          <h1 className="mt-3 text-lg font-bold text-ink">پنل کسب‌وکار</h1>
          <p className="mt-2 text-[12px] leading-6 text-muted">
            {context.user.role === "customer"
              ? "حساب شما از نوع مشتری است. برای ثبت سالن با پشتیبانی زیبا تایم تماس بگیرید (ثبت‌نام کسب‌وکار در فاز ۴ فعال می‌شود)."
              : "هنوز هیچ سالنی به حساب شما متصل نشده است."}
          </p>
          <Link href="/account" className="mt-5 inline-flex h-10 items-center rounded-full bg-primary px-5 text-[13px] text-white">
            بازگشت به حساب کاربری
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="bg-cream py-4 lg:py-6">
      <div className="container-bt grid gap-5 lg:grid-cols-12">
        <BusinessNav
          salon={{ id: context.salon.id, name: context.salon.name, slug: context.salon.slug, coverImage: context.salon.coverImage }}
          salons={context.salons.map((item) => ({ id: item.id, name: item.name }))}
          userName={context.user.fullName}
        />
        <div className="space-y-5 lg:col-span-9">
          {children}
          <div className="rounded-3xl border border-line bg-white p-5 sm:p-6">
            <h2 className="mb-3 text-base font-bold text-ink">پشتیبانی</h2>
            <SupportTicketForm compact />
          </div>
        </div>
      </div>
    </div>
  );
}
