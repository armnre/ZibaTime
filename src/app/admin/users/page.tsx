import type { Metadata } from "next";
import Link from "next/link";
import { Search, Users } from "lucide-react";

import { EmptyState, Panel } from "@/components/ui/panel";
import { AdminBadge, AdminActionButton, UserRoleSelect } from "@/features/admin/admin-actions";
import { requireAdmin } from "@/server/admin";
import { adminListUsers } from "@/server/admin-service";
import { formatJalali, toFa } from "@/lib/utils";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "مدیریت کاربران", robots: { index: false, follow: false } };

const ROLES = ["all", "customer", "business", "admin"] as const;

export default async function AdminUsersPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string; role?: string }>;
}) {
  await requireAdmin();
  const params = await searchParams;
  const role = params.role ?? "all";
  const q = params.q ?? "";
  const rows = await adminListUsers({ role, q: q || undefined });

  const withParams = (updates: Record<string, string | null>) => {
    const query = new URLSearchParams();
    const merged = { role, q, ...updates };
    for (const [key, value] of Object.entries(merged)) if (value) query.set(key, value);
    return `/admin/users?${query.toString()}`;
  };

  return (
    <Panel title="مدیریت کاربران" description="تغییر نقش و فعال/غیرفعال‌سازی حساب" icon={<Users className="size-4" aria-hidden />} action={<span className="text-[11px] text-muted">{toFa(rows.length)} کاربر</span>}>
      <form action="/admin/users" className="mb-4 flex items-center gap-2 rounded-2xl border border-line p-2">
        <Search className="mr-2 size-4 text-primary" aria-hidden />
        <input name="q" defaultValue={q} placeholder="نام، موبایل یا ایمیل…" aria-label="جست‌وجوی کاربر" className="h-9 w-full bg-transparent text-[13px] outline-none" />
        <input type="hidden" name="role" value={role} />
        <button type="submit" className="h-9 rounded-full bg-primary px-4 text-[12px] text-white">جست‌وجو</button>
      </form>

      <div className="mb-4 flex flex-wrap gap-1.5">
        {ROLES.map((item) => (
          <Link key={item} href={withParams({ role: item === "all" ? null : item })} className={role === item ? "rounded-full bg-secondary-soft px-3 py-1 text-[11px] text-primary" : "rounded-full border border-line px-3 py-1 text-[11px] text-muted hover:border-primary"}>
            {item === "all" ? "همه" : item === "customer" ? "مشتری" : item === "business" ? "کسب‌وکار" : "مدیر"}
          </Link>
        ))}
      </div>

      {rows.length === 0 ? (
        <EmptyState icon={<Users className="size-5" aria-hidden />} title="کاربری پیدا نشد" />
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full min-w-[720px] text-right text-[12px]">
            <thead className="text-muted">
              <tr className="border-b border-line">
                <th className="py-2 font-medium">کاربر</th>
                <th className="py-2 font-medium">رزرو / سالن</th>
                <th className="py-2 font-medium">عضویت</th>
                <th className="py-2 font-medium">وضعیت</th>
                <th className="py-2 font-medium">نقش</th>
                <th className="py-2 font-medium">عملیات</th>
              </tr>
            </thead>
            <tbody>
              {rows.map(({ user, bookingCount, salonCount }) => (
                <tr key={user.id} className="border-b border-line/60">
                  <td className="py-3">
                    <p className="font-medium text-ink">{user.fullName}</p>
                    <p className="text-[11px] text-muted">{toFa(user.phone)}{user.email ? ` · ${user.email}` : ""}</p>
                  </td>
                  <td className="py-3 text-muted">{toFa(bookingCount)} / {toFa(salonCount)}</td>
                  <td className="py-3 text-muted">{formatJalali(user.createdAt)}</td>
                  <td className="py-3"><AdminBadge status={user.isActive ? "active" : "suspended"} /></td>
                  <td className="py-3"><UserRoleSelect userId={user.id} role={user.role} /></td>
                  <td className="py-3">
                    {user.isActive ? (
                      <AdminActionButton endpoint="/api/admin/users" body={{ userId: user.id, isActive: false }} label="غیرفعال" variant="danger" confirmLabel="حساب غیرفعال شد" />
                    ) : (
                      <AdminActionButton endpoint="/api/admin/users" body={{ userId: user.id, isActive: true }} label="فعال‌سازی" variant="primary" confirmLabel="حساب فعال شد" />
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </Panel>
  );
}
