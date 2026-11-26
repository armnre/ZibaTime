import { createHash, randomInt } from "node:crypto";
import { and, desc, eq, gt, isNull, sql } from "drizzle-orm";

import { db } from "@/db";
import { otpCodes, users, type User } from "@/db/schema";
import { isLogSmsProvider, sendSms } from "@/server/sms";

export const OTP_TTL_MINUTES = 3;
export const OTP_MAX_ATTEMPTS = 5;
const RESEND_COOLDOWN_SECONDS = 60;

function hashCode(phone: string, code: string) {
  return createHash("sha256")
    .update(`${phone}:${code}:${authSecret()}`)
    .digest("hex");
}

/** Iranian mobile numbers: 09xxxxxxxxx (also accepts +98 / 0098 prefixes). */
export function normalizePhone(input: string): string | null {
  const digits = input.replace(/[^\d+]/g, "").replace(/^\+?0*98/, "0");
  const normalized = digits.startsWith("0") ? digits : `0${digits}`;
  return /^09\d{9}$/.test(normalized) ? normalized : null;
}

export type RequestOtpResult =
  | { ok: true; expiresInSeconds: number; devCode?: string }
  | { ok: false; error: string; retryAfterSeconds?: number };

export async function requestOtp(phone: string): Promise<RequestOtpResult> {
  const [latest] = await db
    .select()
    .from(otpCodes)
    .where(eq(otpCodes.phone, phone))
    .orderBy(desc(otpCodes.createdAt))
    .limit(1);

  if (latest && !latest.consumedAt) {
    const elapsed = (Date.now() - latest.createdAt.getTime()) / 1000;
    if (elapsed < RESEND_COOLDOWN_SECONDS) {
      return {
        ok: false,
        error: "کد قبلی هنوز معتبر است. کمی صبر کنید.",
        retryAfterSeconds: Math.ceil(RESEND_COOLDOWN_SECONDS - elapsed),
      };
    }
  }

  const code = String(randomInt(10000, 99999));
  const expiresAt = new Date(Date.now() + OTP_TTL_MINUTES * 60_000);

  await db.insert(otpCodes).values({ phone, codeHash: hashCode(phone, code), expiresAt });
  await sendSms(phone, `کد ورود شما به زیبا تایم: ${code}\nاعتبار: ${OTP_TTL_MINUTES} دقیقه`);

  return {
    ok: true,
    expiresInSeconds: OTP_TTL_MINUTES * 60,
    // Only exposed while the log-based provider is active (no real SMS gateway
    // configured). Setting SMS_PROVIDER + SMS_API_KEY hides it immediately.
    devCode: isLogSmsProvider() ? code : undefined,
  };
}

export type VerifyOtpResult =
  | { ok: true; user: User; isNewUser: boolean }
  | { ok: false; error: string };

export async function verifyOtp(phone: string, code: string): Promise<VerifyOtpResult> {
  const [record] = await db
    .select()
    .from(otpCodes)
    .where(
      and(eq(otpCodes.phone, phone), isNull(otpCodes.consumedAt), gt(otpCodes.expiresAt, new Date())),
    )
    .orderBy(desc(otpCodes.createdAt))
    .limit(1);

  if (!record) return { ok: false, error: "کد منقضی شده است. دوباره درخواست دهید." };
  if (record.attempts >= OTP_MAX_ATTEMPTS) {
    return { ok: false, error: "تعداد تلاش‌های مجاز تمام شد. کد جدید بگیرید." };
  }

  if (record.codeHash !== hashCode(phone, code)) {
    await db
      .update(otpCodes)
      .set({ attempts: sql`${otpCodes.attempts} + 1` })
      .where(eq(otpCodes.id, record.id));
    return { ok: false, error: "کد وارد شده صحیح نیست." };
  }

  await db.update(otpCodes).set({ consumedAt: new Date() }).where(eq(otpCodes.id, record.id));

  const [existing] = await db.select().from(users).where(eq(users.phone, phone)).limit(1);
  if (existing) return { ok: true, user: existing, isNewUser: false };

  const [created] = await db
    .insert(users)
    .values({ fullName: "کاربر زیبا تایم", phone, role: "customer" })
    .returning();

  return { ok: true, user: created, isNewUser: true };
}

function authSecret() {
  const secret = process.env.AUTH_SECRET;
  if (!secret && process.env.NODE_ENV === "production") {
    throw new Error("AUTH_SECRET must be set in production");
  }
  return secret ?? "zibatime-dev-secret-change-me";
}
