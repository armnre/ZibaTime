import { NextResponse, type NextRequest } from "next/server";

import { SESSION_COOKIE } from "@/lib/auth-constants";

/** Routes that require a signed-in customer. */
const PROTECTED_PAGES = [/^\/booking\/\d+\/confirmation/, /^\/account/, /^\/business/, /^\/auth\/complete-profile/];

/** Simple IP rate limiting for sensitive API endpoints (Edge-safe, in-memory). */
const SENSITIVE_API = [
  { pattern: /^\/api\/auth\/(request-otp|verify-otp)/, limit: 20, windowMs: 600_000 },
  { pattern: /^\/api\/payments\//, limit: 40, windowMs: 300_000 },
  { pattern: /^\/api\/appointments/, limit: 60, windowMs: 300_000 },
  { pattern: /^\/api\/(reviews|coupons|wallet)/, limit: 60, windowMs: 300_000 },
];

const hits = new Map<string, number[]>();

function tooManyRequests(key: string, limit: number, windowMs: number) {
  const now = Date.now();
  const list = (hits.get(key) ?? []).filter((time) => now - time < windowMs);
  if (list.length >= limit) {
    hits.set(key, list);
    return true;
  }
  list.push(now);
  hits.set(key, list);
  return false;
}

export function middleware(request: NextRequest) {
  const { pathname, search } = request.nextUrl;

  const rule = SENSITIVE_API.find((item) => item.pattern.test(pathname));
  if (rule) {
    const ip =
      request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ??
      request.headers.get("x-real-ip") ??
      "unknown";
    if (tooManyRequests(`${rule.pattern.source}:${ip}`, rule.limit, rule.windowMs)) {
      return NextResponse.json(
        { error: "تعداد درخواست‌ها بیش از حد مجاز است. کمی بعد تلاش کنید." },
        { status: 429, headers: { "Retry-After": "60" } },
      );
    }
  }

  if (PROTECTED_PAGES.some((pattern) => pattern.test(pathname))) {
    const hasSession = Boolean(request.cookies.get(SESSION_COOKIE)?.value);
    if (!hasSession) {
      const loginUrl = new URL("/auth/login", request.url);
      loginUrl.searchParams.set("next", `${pathname}${search}`);
      return NextResponse.redirect(loginUrl);
    }
  }

  return NextResponse.next();
}

export const config = {
  matcher: [
    "/api/auth/:path*",
    "/api/payments/:path*",
    "/api/appointments/:path*",
    "/api/reviews/:path*",
    "/api/coupons/:path*",
    "/api/wallet/:path*",
    "/booking/:path*",
    "/account/:path*",
    "/business/:path*",
    "/auth/complete-profile",
  ],
};
