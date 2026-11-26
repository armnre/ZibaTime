import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { Users } from "lucide-react";

import { getBusinessContext, getSalonCustomers } from "@/server/business";
import { formatJalali, formatToman, toFa } from "@/lib/utils";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "مشتری‌ها", robots: { index: false, follow: false } };

export default async function CustomersPage() {
  const context = await getBusinessContext();
  if (!context?.salon) redirect("/business");
  const customers = await getSalonCustomers(context.salon.id);

  return (
    <section className="rounded-3xl border border-line bg-white p-6">
      <h1 className="flex items-center gap-2 text-base font-bold text-ink">
        <span className="flex size-8 items-center justify-center rounded-full bg-secondary-soft text-primary"><Users className="size-4" aria-hidden /></span>
        مشتری‌ها <span className="text-[12px] font-normal text-muted">({toFa(customers.length)} نفر)</span>
      </h1>
      {customers.length === 0 ? (
        <p className="mt-4 rounded-2xl bg-cream p-6 text-center text-[12px] text-muted">هنوز مشتری‌ای نوبت نگرفته است.</p>
      ) : (
        <div className="mt-4 overflow-x-auto">
          <table className="w-full text-right text-[12px]">
            <thead className="text-muted">
              <tr className="border-b border-line">
                <th className="py-2 font-medium">نام</th>
                <th className="py-2 font-medium">موبایل</th>
                <th className="py-2 font-medium">نوبت‌ها</th>
                <th className="py-2 font-medium">انجام‌شده</th>
                <th className="py-2 font-medium">مجموع خرید</th>
                <th className="py-2 font-medium">آخرین مراجعه</th>
              </tr>
            </thead>
            <tbody>
              {customers.map((customer) => (
                <tr key={customer.id} className="border-b border-line/60">
                  <td className="py-3 font-medium text-ink">{customer.fullName}</td>
                  <td className="py-3 text-muted">{toFa(customer.phone)}</td>
                  <td className="py-3">{toFa(customer.visits)}</td>
                  <td className="py-3">{toFa(customer.completed)}</td>
                  <td className="py-3 text-primary">{formatToman(customer.spent)}</td>
                  <td className="py-3 text-muted">{formatJalali(new Date(customer.lastVisit))}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}
