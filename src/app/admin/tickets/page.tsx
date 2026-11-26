import type { Metadata } from "next";
import Link from "next/link";
import { LifeBuoy, MessageSquare } from "lucide-react";

import { EmptyState, Panel, StatCard } from "@/components/ui/panel";
import { AdminBadge, AdminActionButton } from "@/features/admin/admin-actions";
import { TicketMessages, TicketReply } from "@/features/admin/ticket-thread";
import { requireAdmin } from "@/server/admin";
import { adminListTickets, getTicketThread } from "@/server/admin-service";
import { formatJalali, toFa } from "@/lib/utils";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "پشتیبانی و شکایات", robots: { index: false, follow: false } };

const FILTERS = ["all", "open", "in_progress", "resolved"] as const;

export default async function AdminTicketsPage({
  searchParams,
}: {
  searchParams: Promise<{ status?: string; id?: string }>;
}) {
  await requireAdmin();
  const params = await searchParams;
  const status = params.status ?? "all";
  const openId = Number(params.id);
  const [{ items, counts }, thread] = await Promise.all([
    adminListTickets(status),
    Number.isInteger(openId) && openId > 0 ? getTicketThread(openId) : Promise.resolve(null),
  ]);

  return (
    <>
      <section className="grid gap-3 sm:grid-cols-3">
        <StatCard label="تیکت باز" value={toFa(counts.open)} icon={<LifeBuoy className="size-4" aria-hidden />} tone="primary" />
        <StatCard label="در حال بررسی" value={toFa(counts.inProgress)} icon={<MessageSquare className="size-4" aria-hidden />} />
        <StatCard label="حل‌شده" value={toFa(counts.resolved)} icon={<LifeBuoy className="size-4" aria-hidden />} />
      </section>

      <Panel
        title="صندوق پشتیبانی"
        description="تیکت‌های مشتریان و کسب‌وکارها — پاسخ، تغییر وضعیت و پیگیری"
        icon={<LifeBuoy className="size-4" aria-hidden />}
      >
        <div className="mb-4 flex flex-wrap gap-1.5">
          {FILTERS.map((filter) => (
            <Link
              key={filter}
              href={`/admin/tickets?status=${filter}`}
              className={status === filter ? "rounded-full bg-secondary-soft px-3 py-1 text-[11px] text-primary" : "rounded-full border border-line px-3 py-1 text-[11px] text-muted hover:border-primary"}
            >
              {filter === "all" ? "همه" : filter === "open" ? "باز" : filter === "in_progress" ? "در حال بررسی" : "حل‌شده"}
            </Link>
          ))}
        </div>

        {items.length === 0 ? (
          <EmptyState icon={<LifeBuoy className="size-5" aria-hidden />} title="تیکتی با این فیلتر وجود ندارد" description="کاربران از داشبورد خود می‌توانند تیکت ثبت کنند." />
        ) : (
          <ul className="divide-y divide-line/70 overflow-hidden rounded-2xl border border-line text-[12px]">
            {items.map(({ ticket, userName, userPhone, salonName, messages }) => (
              <li key={ticket.id} className="p-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <p className="font-medium text-ink">{ticket.title}</p>
                    <p className="text-[11px] text-muted">
                      {userName} · {toFa(userPhone)}
                      {salonName ? ` · ${salonName}` : ""} · {formatJalali(ticket.createdAt)}
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    <AdminBadge status={ticket.status} />
                    <Link
                      href={`/admin/tickets?status=${status}&id=${ticket.id}`}
                      className="inline-flex h-8 items-center gap-1 rounded-full bg-secondary-soft px-3 text-[11px] text-primary"
                    >
                      <MessageSquare className="size-3" aria-hidden />
                      گفتگو ({toFa(messages)})
                    </Link>
                    {ticket.status === "open" ? (
                      <AdminActionButton endpoint="/api/admin/tickets" body={{ ticketId: ticket.id, status: "in_progress" }} label="بررسی" variant="secondary" confirmLabel="در حال بررسی" />
                    ) : null}
                  </div>
                </div>

                {thread?.ticket.id === ticket.id ? (
                  <div className="mt-4 space-y-4 rounded-2xl bg-cream p-4">
                    <TicketMessages
                      messages={thread.messages.map((message) => ({
                        id: message.message.id,
                        body: message.message.body,
                        isAdmin: message.message.isAdmin,
                        createdAt: message.message.createdAt.toISOString(),
                        senderName: message.senderName,
                      }))}
                    />
                    <TicketReply ticketId={ticket.id} status={ticket.status} />
                  </div>
                ) : null}
              </li>
            ))}
          </ul>
        )}
      </Panel>
    </>
  );
}
