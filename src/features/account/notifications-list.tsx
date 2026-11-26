"use client";

import { useState } from "react";
import Link from "next/link";
import { BellOff, CheckCheck } from "lucide-react";

import { Button } from "@/components/ui/button";
import { useSession } from "@/features/auth/session-store";
import { cn, relativeTimeFa } from "@/lib/utils";

type Item = {
  id: number;
  title: string;
  body: string | null;
  href: string | null;
  isRead: boolean;
  createdAt: string;
  type: string;
};

export function NotificationsList({ initial }: { initial: Item[] }) {
  const [items, setItems] = useState(initial);
  const setUnread = useSession((state) => state.setUnread);
  const [loading, setLoading] = useState(false);

  const markAll = async () => {
    setLoading(true);
    await fetch("/api/notifications", { method: "POST" });
    setItems((list) => list.map((item) => ({ ...item, isRead: true })));
    setUnread(0);
    setLoading(false);
  };

  const markOne = async (id: number) => {
    await fetch(`/api/notifications/${id}`, { method: "POST" });
    setItems((list) => list.map((item) => (item.id === id ? { ...item, isRead: true } : item)));
    setUnread(Math.max(0, items.filter((item) => !item.isRead && item.id !== id).length));
  };

  const unread = items.filter((item) => !item.isRead).length;

  return (
    <div>
      <div className="mb-3 flex items-center justify-between">
        <p className="text-[12px] text-muted">{unread > 0 ? `${unread} اعلان خوانده‌نشده` : "همه اعلان‌ها خوانده شده"}</p>
        {unread > 0 ? (
          <Button size="sm" variant="secondary" loading={loading} onClick={() => void markAll()} icon={<CheckCheck className="size-4" aria-hidden />}>
            خواندن همه
          </Button>
        ) : null}
      </div>
      {items.length === 0 ? (
        <p className="flex flex-col items-center gap-2 rounded-2xl border border-dashed border-secondary bg-cream p-8 text-center text-[12px] text-muted">
          <BellOff className="size-6 text-primary" aria-hidden />
          هنوز اعلانی ندارید
        </p>
      ) : (
        <ul className="divide-y divide-line/70 overflow-hidden rounded-2xl border border-line">
          {items.map((item) => (
            <li key={item.id} className={cn("flex items-start gap-3 p-4", !item.isRead && "bg-secondary-soft/40")}>
              <span className={cn("mt-1.5 size-2 shrink-0 rounded-full", item.isRead ? "bg-line" : "bg-primary")} aria-hidden />
              <div className="flex-1">
                <p className="text-[13px] font-medium text-ink">{item.title}</p>
                {item.body ? <p className="mt-1 whitespace-pre-line text-[12px] leading-6 text-muted">{item.body}</p> : null}
                <div className="mt-1 flex items-center gap-3 text-[11px] text-muted">
                  <span>{relativeTimeFa(new Date(item.createdAt))}</span>
                  {item.href ? (
                    <Link href={item.href} onClick={() => void markOne(item.id)} className="text-primary hover:underline">
                      مشاهده
                    </Link>
                  ) : null}
                  {!item.isRead ? (
                    <button type="button" onClick={() => void markOne(item.id)} className="hover:text-primary">
                      علامت خوانده‌شده
                    </button>
                  ) : null}
                </div>
              </div>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
