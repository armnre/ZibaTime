"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { LifeBuoy, Send } from "lucide-react";
import { AnimatePresence, motion } from "framer-motion";

import { Button } from "@/components/ui/button";
import { toast } from "@/components/ui/toast";
import { cn, relativeTimeFa } from "@/lib/utils";

export type TicketMessage = {
  id: number;
  body: string;
  isAdmin: boolean;
  createdAt: string;
  senderName: string | null;
};

export type TicketThread = {
  id: number;
  title: string;
  subject: string;
  status: string;
  salonName: string | null;
  userName: string;
  createdAt: string;
  messages: TicketMessage[];
};

/** Admin reply box for a ticket thread. */
export function TicketReply({ ticketId, status }: { ticketId: number; status: string }) {
  const router = useRouter();
  const [reply, setReply] = useState("");
  const [loading, setLoading] = useState(false);
  const [closing, setClosing] = useState(false);

  const send = async (alsoResolve: boolean) => {
    if (!reply.trim() && !alsoResolve) {
      toast({ tone: "error", title: "متن پاسخ را وارد کنید" });
      return;
    }
    setLoading(true);
    setClosing(alsoResolve);
    try {
      const response = await fetch("/api/admin/tickets", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ticketId,
          ...(reply.trim() ? { reply } : {}),
          ...(alsoResolve ? { status: "resolved" } : {}),
        }),
      });
      const json = (await response.json()) as { ok?: boolean; error?: string };
      if (!response.ok || !json.ok) {
        toast({ tone: "error", title: json.error ?? "ارسال پاسخ ناموفق بود" });
        return;
      }
      toast({ tone: "success", title: alsoResolve ? "تیکت حل و پاسخ ثبت شد" : "پاسخ ثبت شد" });
      setReply("");
      router.refresh();
    } finally {
      setLoading(false);
      setClosing(false);
    }
  };

  return (
    <div className="space-y-2 border-t border-line pt-4">
      <textarea
        value={reply}
        onChange={(event) => setReply(event.target.value.slice(0, 2000))}
        rows={3}
        placeholder="پاسخ خود را به کاربر بنویسید…"
        aria-label="متن پاسخ"
        className="w-full rounded-2xl border border-line p-3 text-[12px] outline-none focus:border-primary"
      />
      <div className="flex flex-wrap items-center gap-2">
        <Button size="sm" loading={loading} onClick={() => void send(false)} icon={<Send className="size-3.5" aria-hidden />}>
          ارسال پاسخ
        </Button>
        {status !== "resolved" && status !== "closed" ? (
          <Button size="sm" variant="secondary" loading={loading && closing} onClick={() => { setClosing(true); void send(true); }} icon={<LifeBuoy className="size-3.5" aria-hidden />}>
            پاسخ و بستن تیکت
          </Button>
        ) : null}
      </div>
    </div>
  );
}

/** Conversation bubble list shared by admin + user views. */
export function TicketMessages({ messages }: { messages: TicketMessage[] }) {
  return (
    <ol className="space-y-3">
      <AnimatePresence initial={false}>
        {messages.map((message) => (
          <motion.li
            key={message.id}
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            className={cn("max-w-[92%] rounded-2xl p-3 text-[12px] leading-6", message.isAdmin ? "mr-auto bg-secondary-soft text-ink" : "bg-cream text-ink")}
          >
            <p className="mb-1 flex items-center gap-2 text-[10px] text-muted">
              <b className={message.isAdmin ? "text-primary" : "text-accent"}>{message.senderName ?? "کاربر"}</b>
              {relativeTimeFa(new Date(message.createdAt))}
            </p>
            <p className="whitespace-pre-line">{message.body}</p>
          </motion.li>
        ))}
      </AnimatePresence>
    </ol>
  );
}
