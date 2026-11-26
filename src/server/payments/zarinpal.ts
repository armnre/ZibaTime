/**
 * ZarinPal integration (sandbox + production).
 *
 * ZARINPAL_MERCHANT_ID   — merchant uuid (sandbox accepts any valid uuid)
 * ZARINPAL_SANDBOX=true  — use https://sandbox.zarinpal.com
 *
 * Amounts are sent in **Rial** (ZarinPal's unit); the platform stores Toman.
 */

const SANDBOX_BASE = "https://sandbox.zarinpal.com";
const LIVE_BASE = "https://payment.zarinpal.com";

export function isSandbox() {
  return process.env.ZARINPAL_SANDBOX !== "false";
}

function baseUrl() {
  return isSandbox() ? SANDBOX_BASE : LIVE_BASE;
}

export function merchantId() {
  // sandbox merchants accept any well-formed uuid
  return process.env.ZARINPAL_MERCHANT_ID ?? "00000000-0000-0000-0000-000000000000";
}

export function startPayUrl(authority: string) {
  return `${baseUrl()}/pg/StartPay/${authority}`;
}

export type ZarinpalRequestResult =
  | { ok: true; authority: string; payUrl: string; simulated: boolean }
  | { ok: false; error: string };

export async function requestPayment(input: {
  amountToman: number;
  description: string;
  callbackUrl: string;
  mobile?: string;
  email?: string;
}): Promise<ZarinpalRequestResult> {
  const payload = {
    merchant_id: merchantId(),
    amount: Math.max(1000, input.amountToman) * 10, // Toman → Rial
    description: input.description,
    callback_url: input.callbackUrl,
    metadata: { mobile: input.mobile, email: input.email },
  };

  try {
    const response = await fetch(`${baseUrl()}/pg/v4/payment/request.json`, {
      method: "POST",
      headers: { "Content-Type": "application/json", Accept: "application/json" },
      body: JSON.stringify(payload),
      cache: "no-store",
      signal: AbortSignal.timeout(12_000),
    });

    const json = (await response.json()) as {
      data?: { code?: number; authority?: string; message?: string };
      errors?: unknown;
    };

    const code = json?.data?.code;
    const authority = json?.data?.authority;

    if (code === 100 && authority) {
      return { ok: true, authority, payUrl: startPayUrl(authority), simulated: false };
    }

    return {
      ok: false,
      error: `درگاه پرداخت پاسخ نامعتبر داد (کد ${code ?? "نامشخص"})`,
    };
  } catch (error) {
    console.error("zarinpal request failed", error);
    return { ok: false, error: "ارتباط با درگاه پرداخت برقرار نشد" };
  }
}

export type ZarinpalVerifyResult =
  | { ok: true; refId: string; cardPan?: string }
  | { ok: false; error: string; alreadyVerified?: boolean };

export async function verifyPayment(input: {
  authority: string;
  amountToman: number;
}): Promise<ZarinpalVerifyResult> {
  try {
    const response = await fetch(`${baseUrl()}/pg/v4/payment/verify.json`, {
      method: "POST",
      headers: { "Content-Type": "application/json", Accept: "application/json" },
      body: JSON.stringify({
        merchant_id: merchantId(),
        amount: Math.max(1000, input.amountToman) * 10,
        authority: input.authority,
      }),
      cache: "no-store",
      signal: AbortSignal.timeout(12_000),
    });

    const json = (await response.json()) as {
      data?: { code?: number; ref_id?: number; card_pan?: string; message?: string };
    };

    const code = json?.data?.code;
    if (code === 100 || code === 101) {
      return {
        ok: true,
        refId: String(json?.data?.ref_id ?? input.authority),
        cardPan: json?.data?.card_pan,
      };
    }

    return { ok: false, error: `تأیید پرداخت ناموفق بود (کد ${code ?? "نامشخص"})` };
  } catch (error) {
    console.error("zarinpal verify failed", error);
    return { ok: false, error: "ارتباط با درگاه پرداخت برقرار نشد" };
  }
}
