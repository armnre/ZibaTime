"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Apple, Download, MonitorSmartphone, Share2, X } from "lucide-react";
import { motion } from "framer-motion";

import { toast } from "@/components/ui/toast";
import { cn, toFa } from "@/lib/utils";

function isStandalone() {
  if (typeof window === "undefined") return false;
  return (
    window.matchMedia("(display-mode: standalone)").matches ||
    (window.navigator as Navigator & { standalone?: boolean }).standalone === true
  );
}

type InstallPromptEvent = Event & {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: "accepted" | "dismissed" }>;
};

/** Registers the service worker once per session. */
export function ServiceWorkerRegistrar() {
  useEffect(() => {
    if (!("serviceWorker" in navigator)) return;
    const register = () => {
      navigator.serviceWorker.register("/sw.js", { scope: "/" }).catch((error) => {
        console.warn("service worker registration failed", error);
      });
    };
    if (document.readyState === "complete") register();
    else window.addEventListener("load", register, { once: true });
    return () => window.removeEventListener("load", register);
  }, []);

  return null;
}

export function PwaInstallCard() {
  const [promptEvent, setPromptEvent] = useState<InstallPromptEvent | null>(null);
  const [installed, setInstalled] = useState(isStandalone);
  const [iosOpen, setIosOpen] = useState(false);
  const [isIos] = useState(() => /iphone|ipad|ipod/i.test(navigator.userAgent));

  useEffect(() => {
    const onBeforeInstall = (event: Event) => {
      event.preventDefault();
      setPromptEvent(event as InstallPromptEvent);
    };
    const onInstalled = () => {
      setInstalled(true);
      setPromptEvent(null);
      toast({ tone: "success", title: "زیبا تایم نصب شد 🌸", description: "از صفحه اصلی اپ استفاده کنید." });
    };

    window.addEventListener("beforeinstallprompt", onBeforeInstall);
    window.addEventListener("appinstalled", onInstalled);
    return () => {
      window.removeEventListener("beforeinstallprompt", onBeforeInstall);
      window.removeEventListener("appinstalled", onInstalled);
    };
  }, []);

  const install = async () => {
    if (!promptEvent) {
      setIosOpen(true);
      return;
    }
    await promptEvent.prompt();
    const choice = await promptEvent.userChoice;
    if (choice.outcome === "accepted") setInstalled(true);
    setPromptEvent(null);
  };

  return (
    <>
      <div className="flex flex-wrap items-center gap-3">
        <button
          type="button"
          onClick={() => void install()}
          disabled={installed}
          className={cn(
            "inline-flex h-12 items-center gap-2 rounded-full px-6 text-[13px] font-medium transition-colors",
            installed ? "bg-success-soft text-success" : "bg-primary text-white hover:bg-primary-hover",
          )}
        >
          <Download className="size-4" aria-hidden />
          {installed ? "نصب شده ✓" : "نصب اپلیکیشن روی گوشی"}
        </button>

        {isIos || !promptEvent ? (
          <button
            type="button"
            onClick={() => setIosOpen(true)}
            className="inline-flex h-12 items-center gap-2 rounded-full border border-accent/30 bg-white px-5 text-[13px] text-accent transition-colors hover:border-accent"
          >
            <Apple className="size-4" aria-hidden />
            راهنمای نصب در iOS
          </button>
        ) : null}

        {installed ? (
          <span className="text-[12px] text-muted">اپ به‌صورت مستقل روی دستگاه شما اجرا می‌شود.</span>
        ) : null}
      </div>

      {iosOpen ? (
        <div
          className="fixed inset-0 z-[120] flex items-end justify-center bg-[#1f1f1f]/60 p-0 backdrop-blur-sm sm:items-center sm:p-4"
          role="dialog"
          aria-modal="true"
          aria-label="راهنمای نصب"
          onClick={() => setIosOpen(false)}
        >
          <motion.div
            initial={{ y: 40, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            className="w-full max-w-md rounded-t-[28px] bg-white p-6 pb-[calc(1.5rem+env(safe-area-inset-bottom))] sm:rounded-3xl sm:pb-6"
            onClick={(event) => event.stopPropagation()}
          >
            <div className="mb-4 flex items-center justify-between">
              <h2 className="flex items-center gap-2 text-base font-bold text-ink">
                <MonitorSmartphone className="size-5 text-primary" aria-hidden />
                نصب زیبا تایم روی گوشی
              </h2>
              <button
                type="button"
                onClick={() => setIosOpen(false)}
                className="flex size-9 items-center justify-center rounded-full text-muted hover:bg-cream hover:text-primary"
                aria-label="بستن راهنما"
              >
                <X className="size-5" />
              </button>
            </div>

            <ol className="space-y-3 text-[13px] leading-7">
              <li className="rounded-2xl bg-cream p-3">
                <b className="text-primary">اندروید / کروم / اج:</b> روی دکمه «نصب اپلیکیشن روی گوشی» بزنید و تأیید کنید.
              </li>
              <li className="rounded-2xl bg-cream p-3">
                <b className="text-primary">iOS (سافاری):</b>
                <span className="mt-1 flex flex-wrap items-center gap-2">
                  دکمه <Share2 className="size-4 text-primary" aria-hidden /> را بزنید
                  <span className="text-muted">→</span>
                  «Add to Home Screen»
                  <span className="text-muted">→</span>
                  «Add»
                </span>
              </li>
              <li className="rounded-2xl bg-cream p-3">
                <b className="text-primary">دسکتاپ:</b> آیکون نصب در نوار آدرس مرورگر را انتخاب کنید.
              </li>
            </ol>

            <p className="mt-4 text-[12px] leading-6 text-muted">
              پس از نصب، زیبا تایم بدون نوار آدرس و مثل یک اپ مستقل باز می‌شود و در نبود اینترنت هم آخرین
              صفحه‌های دیده‌شده در دسترس هستند.
            </p>

            <Link
              href="/"
              className="mt-4 inline-flex h-11 w-full items-center justify-center rounded-full bg-primary text-[13px] font-medium text-white transition-colors hover:bg-primary-hover"
            >
              متوجه شدم
            </Link>
          </motion.div>
        </div>
      ) : null}
    </>
  );
}

/** Floating install bubble — only appears once the browser offers installation. */
export function PwaInstallBubble() {
  const [promptEvent, setPromptEvent] = useState<InstallPromptEvent | null>(null);
  const [hidden, setHidden] = useState(true);

  useEffect(() => {
    // browser-only dismissal check (SSR-safe: never reads window during render)
    if (isStandalone() || window.localStorage.getItem("bt_install_dismissed") === "1") return;
    setHidden(false);
  }, []);

  useEffect(() => {
    if (hidden) return;
    const onBeforeInstall = (event: Event) => {
      event.preventDefault();
      setPromptEvent(event as InstallPromptEvent);
    };
    window.addEventListener("beforeinstallprompt", onBeforeInstall);
    return () => window.removeEventListener("beforeinstallprompt", onBeforeInstall);
  }, [hidden]);

  if (hidden || !promptEvent) return null;

  return (
    <motion.div
      initial={{ y: 30, opacity: 0 }}
      animate={{ y: 0, opacity: 1 }}
      className="fixed bottom-above-tabbar inset-x-3 z-[85] flex items-center gap-3 rounded-3xl border border-line bg-white/95 p-3 shadow-[0_24px_50px_-24px_rgba(214,51,132,0.6)] backdrop-blur-xl sm:inset-x-auto sm:right-5 sm:w-96"
    >
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src="/icons/icon-192.png" alt="" className="size-11 shrink-0 rounded-2xl shadow-sm" />
      <div className="flex-1">
        <p className="text-[13px] font-bold text-ink">زیبا تایم را نصب کن</p>
        <p className="text-[11px] text-muted">دسترسی سریع، مثل یک اپ واقعی</p>
      </div>
      <button
        type="button"
        onClick={async () => {
          await promptEvent.prompt();
          setPromptEvent(null);
        }}
        className="h-10 rounded-full bg-primary px-5 text-[12.5px] font-medium text-white transition-colors hover:bg-primary-hover"
      >
        نصب
      </button>
      <button
        type="button"
        onClick={() => {
          window.localStorage.setItem("bt_install_dismissed", "1");
          setHidden(true);
        }}
        className="flex size-8 items-center justify-center rounded-full text-muted hover:bg-cream"
        aria-label="بستن پیشنهاد نصب"
      >
        <X className="size-4" />
      </button>
    </motion.div>
  );
}

export const PWA_STEPS_COUNT = toFa(3);
