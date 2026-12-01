"use client";

import { useEffect, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { RefreshCw, WifiOff } from "lucide-react";

/**
 * Registers the service worker, offers a one-tap refresh when a new version
 * is waiting, and shows a slim banner while the device is offline.
 */
export function PwaAppShell() {
  const [waiting, setWaiting] = useState<ServiceWorker | null>(null);
  const [offline, setOffline] = useState(false);

  useEffect(() => {
    const sync = () => setOffline(!navigator.onLine);
    window.addEventListener("online", sync);
    window.addEventListener("offline", sync);
    const initial = window.setTimeout(sync, 0);
    return () => {
      window.clearTimeout(initial);
      window.removeEventListener("online", sync);
      window.removeEventListener("offline", sync);
    };
  }, []);

  useEffect(() => {
    if (!("serviceWorker" in navigator) || process.env.NODE_ENV !== "production") return;
    let refreshing = false;
    const onControllerChange = () => {
      if (refreshing) return;
      refreshing = true;
      window.location.reload();
    };
    navigator.serviceWorker.addEventListener("controllerchange", onControllerChange);

    const register = async () => {
      try {
        const registration = await navigator.serviceWorker.register("/sw.js", { scope: "/" });
        if (registration.waiting && navigator.serviceWorker.controller) setWaiting(registration.waiting);
        registration.addEventListener("updatefound", () => {
          const worker = registration.installing;
          worker?.addEventListener("statechange", () => {
            if (worker.state === "installed" && navigator.serviceWorker.controller) setWaiting(worker);
          });
        });
        // check for a fresh version whenever the app comes back to the foreground
        document.addEventListener("visibilitychange", () => {
          if (document.visibilityState === "visible") void registration.update();
        });
      } catch (error) {
        console.warn("service worker registration failed", error);
      }
    };
    if (document.readyState === "complete") void register();
    else window.addEventListener("load", () => void register(), { once: true });

    return () => navigator.serviceWorker.removeEventListener("controllerchange", onControllerChange);
  }, []);

  return (
    <>
      <AnimatePresence>
        {offline ? (
          <motion.div
            key="offline"
            initial={{ y: -40, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            exit={{ y: -40, opacity: 0 }}
            role="status"
            className="fixed inset-x-0 top-0 z-[130] flex items-center justify-center gap-2 bg-ink pb-2 pt-[calc(0.5rem+env(safe-area-inset-top))] text-[12px] text-white"
          >
            <WifiOff className="size-4" aria-hidden />
            اتصال اینترنت برقرار نیست؛ صفحه‌های ذخیره‌شده در دسترس‌اند.
          </motion.div>
        ) : null}
      </AnimatePresence>

      <AnimatePresence>
        {waiting ? (
          <motion.div
            key="update"
            initial={{ y: 30, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            exit={{ y: 30, opacity: 0 }}
            role="alert"
            className="fixed inset-x-3 bottom-above-tabbar z-[125] mx-auto flex max-w-md items-center gap-3 rounded-3xl bg-ink p-3 ps-4 text-white shadow-2xl sm:right-5 sm:left-auto sm:mx-0"
          >
            <p className="flex-1 text-[12.5px] leading-6">نسخه تازه زیبا تایم آماده است.</p>
            <button
              type="button"
              onClick={() => waiting.postMessage("SKIP_WAITING")}
              className="inline-flex h-10 items-center gap-1.5 rounded-full bg-primary px-4 text-[12.5px] font-medium"
            >
              <RefreshCw className="size-4" aria-hidden />
              به‌روزرسانی
            </button>
          </motion.div>
        ) : null}
      </AnimatePresence>
    </>
  );
}
