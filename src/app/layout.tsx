import type { Metadata, Viewport } from "next";
import type { ReactNode } from "react";

import { Header } from "@/components/layout/header";
import { Footer } from "@/components/layout/footer";
import { Suspense } from "react";
import { MobileTabBar } from "@/components/layout/mobile-tab-bar";
import { Toaster } from "@/components/ui/toast";
import { SessionProvider } from "@/features/auth/session-provider";
import { PwaInstallBubble, ServiceWorkerRegistrar } from "@/features/pwa/install";
import "./globals.css";

export const metadata: Metadata = {
  metadataBase: new URL(process.env.NEXT_PUBLIC_SITE_URL ?? "https://zibatime.com"),
  title: {
    default: "زیبا تایم | رزرو آنلاین نوبت سالن‌های زیبایی",
    template: "%s | زیبا تایم",
  },
  description:
    "زیبا تایم پلتفرم رزرو آنلاین نوبت سالن‌های زیبایی، آرایشگاه‌ها و کلینیک‌های زیبایی در ایران است. بهترین سالن‌ها و متخصصان زیبایی شهر خود را پیدا کنید و نوبت بگیرید.",
  keywords: [
    "رزرو نوبت آرایشگاه",
    "سالن زیبایی",
    "کلینیک زیبایی",
    "نوبت آنلاین زیبایی",
    "زیبا تایم",
  ],
  openGraph: {
    type: "website",
    locale: "fa_IR",
    siteName: "زیبا تایم",
    title: "زیبا تایم | زیبایی، همین حالا نوبت بگیر",
    description:
      "بهترین سالن‌ها و متخصصان زیبایی را در شهر خود پیدا کنید و به راحتی نوبت رزرو کنید.",
    images: ["/images/hero.jpg"],
  },
  robots: { index: true, follow: true },
  manifest: "/manifest.json",
  appleWebApp: {
    capable: true,
    title: "زیبا تایم",
    statusBarStyle: "default",
    startupImage: [{ url: "/icons/apple-splash.png" }],
  },
  icons: {
    icon: [
      { url: "/icons/icon-192.png", sizes: "192x192", type: "image/png" },
      { url: "/icons/icon-512.png", sizes: "512x512", type: "image/png" },
    ],
    apple: [{ url: "/icons/apple-touch-icon.png", sizes: "180x180" }],
  },
  alternates: { canonical: "/" },
  applicationName: "زیبا تایم",
  formatDetection: { telephone: false },
};

export const viewport: Viewport = {
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#FFF7FA" },
    { media: "(prefers-color-scheme: dark)", color: "#2B1D25" },
  ],
  width: "device-width",
  initialScale: 1,
  maximumScale: 5,
  viewportFit: "cover",
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="fa" dir="rtl">
      <body className="flex min-h-dvh flex-col bg-white text-ink antialiased">
        <a
          href="#main-content"
          className="sr-only focus:not-sr-only focus:absolute focus:right-4 focus:top-4 focus:z-[200] focus:rounded-full focus:bg-primary focus:px-4 focus:py-2 focus:text-white"
        >
          پرش به محتوای اصلی
        </a>
        <SessionProvider />
        <Header />
        <main id="main-content" className="flex-1">
          {children}
        </main>
        <Footer />
        <Suspense fallback={null}>
          <MobileTabBar />
        </Suspense>
        <Toaster />
        <PwaInstallBubble />
        <ServiceWorkerRegistrar />
      </body>
    </html>
  );
}
