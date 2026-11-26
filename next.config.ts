import type { NextConfig } from "next";

const isProd = process.env.NODE_ENV === "production";

/** Content Security Policy — keeps room for the OSM map iframe and ZarinPal redirects. */
const csp = [
  "default-src 'self'",
  "script-src 'self' 'unsafe-inline'" + (isProd ? "" : " 'unsafe-eval'"),
  "style-src 'self' 'unsafe-inline'",
  "img-src 'self' data: blob: https://*.tile.openstreetmap.org https://*.openstreetmap.org",
  "worker-src 'self'",
  "manifest-src 'self'",
  "font-src 'self' data:",
  "connect-src 'self' https://sandbox.zarinpal.com https://payment.zarinpal.com",
  "frame-src 'self' https://www.openstreetmap.org https://sandbox.zarinpal.com https://payment.zarinpal.com",
  "form-action 'self' https://sandbox.zarinpal.com https://payment.zarinpal.com",
  "frame-ancestors 'self'",
  "base-uri 'self'",
  "object-src 'none'",
].join("; ");

const nextConfig: NextConfig = {
  reactStrictMode: true,
  poweredByHeader: false,
  compress: true,
  images: {
    formats: ["image/avif", "image/webp"],
    deviceSizes: [360, 480, 640, 828, 1080, 1200, 1600, 1920],
    imageSizes: [64, 80, 96, 128, 200, 256, 384],
    remotePatterns: [
      // reserved for a future CDN / business-uploaded media bucket
      { protocol: "https", hostname: "cdn.zibatime.com" },
    ],
  },
  async headers() {
    return [
      {
        source: "/:path*",
        headers: [
          { key: "Content-Security-Policy", value: csp },
          { key: "X-Frame-Options", value: "SAMEORIGIN" },
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
          { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=(self)" },
          { key: "X-DNS-Prefetch-Control", value: "on" },
          ...(isProd
            ? [
                {
                  key: "Strict-Transport-Security",
                  value: "max-age=63072000; includeSubDomains; preload",
                },
              ]
            : []),
        ],
      },
      {
        source: "/fonts/:path*",
        headers: [{ key: "Cache-Control", value: "public, max-age=31536000, immutable" }],
      },
      {
        source: "/images/:path*",
        headers: [{ key: "Cache-Control", value: "public, max-age=2592000, must-revalidate" }],
      },
    ];
  },
};

export default nextConfig;
