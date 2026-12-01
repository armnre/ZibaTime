"use client";

import { useEffect } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { AlertTriangle, CheckCircle2, Info, X, XCircle } from "lucide-react";
import { create } from "zustand";

import { cn } from "@/lib/utils";

export type ToastTone = "success" | "error" | "info" | "warning";

export type ToastItem = {
  id: number;
  title: string;
  description?: string;
  tone: ToastTone;
};

type ToastStore = {
  toasts: ToastItem[];
  push: (toast: Omit<ToastItem, "id">) => void;
  dismiss: (id: number) => void;
};

export const useToastStore = create<ToastStore>((set) => ({
  toasts: [],
  push: (toast) =>
    set((state) => ({ toasts: [...state.toasts, { ...toast, id: Date.now() + Math.random() }] })),
  dismiss: (id) => set((state) => ({ toasts: state.toasts.filter((item) => item.id !== id) })),
}));

export function toast(input: Omit<ToastItem, "id">) {
  useToastStore.getState().push(input);
}

const toneStyles: Record<ToastTone, { icon: typeof CheckCircle2; className: string }> = {
  success: { icon: CheckCircle2, className: "text-success bg-success-soft" },
  error: { icon: XCircle, className: "text-danger bg-danger-soft" },
  info: { icon: Info, className: "text-info bg-info-soft" },
  warning: { icon: AlertTriangle, className: "text-warning bg-warning-soft" },
};

function ToastCard({ item }: { item: ToastItem }) {
  const dismiss = useToastStore((state) => state.dismiss);
  const { icon: Icon, className } = toneStyles[item.tone];

  useEffect(() => {
    const timeout = setTimeout(() => dismiss(item.id), 4200);
    return () => clearTimeout(timeout);
  }, [dismiss, item.id]);

  return (
    <motion.div
      layout
      initial={{ opacity: 0, y: 16, scale: 0.96 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      exit={{ opacity: 0, y: 12, scale: 0.96 }}
      transition={{ duration: 0.22 }}
      className="pointer-events-auto flex w-[min(360px,calc(100vw-2rem))] items-start gap-3 rounded-2xl border border-line bg-white p-3 shadow-[0_18px_40px_-24px_rgba(214,51,132,0.6)]"
      role="status"
    >
      <span className={cn("flex size-9 shrink-0 items-center justify-center rounded-xl", className)}>
        <Icon className="size-5" aria-hidden />
      </span>
      <div className="flex-1">
        <p className="text-sm font-medium text-ink">{item.title}</p>
        {item.description ? (
          <p className="mt-0.5 text-xs leading-5 text-muted">{item.description}</p>
        ) : null}
      </div>
      <button
        type="button"
        onClick={() => dismiss(item.id)}
        className="text-muted transition-colors hover:text-primary"
        aria-label="بستن پیام"
      >
        <X className="size-4" />
      </button>
    </motion.div>
  );
}

export function Toaster() {
  const toasts = useToastStore((state) => state.toasts);
  return (
    <div className="pointer-events-none fixed bottom-above-tabbar inset-x-0 z-[120] flex flex-col items-center gap-2 px-4 sm:inset-x-auto sm:left-5 sm:items-start sm:px-0">
      <AnimatePresence initial={false}>
        {toasts.map((item) => (
          <ToastCard key={item.id} item={item} />
        ))}
      </AnimatePresence>
    </div>
  );
}
