/**
 * SMS abstraction.
 *
 * Development / preview  → LogSmsProvider (prints to the server console).
 * Production             → set SMS_PROVIDER=kavenegar|ghasedak + SMS_API_KEY
 *                          and the matching provider is used automatically.
 */

export type SmsProvider = {
  name: string;
  send: (phone: string, message: string) => Promise<{ ok: boolean; error?: string }>;
};

const logProvider: SmsProvider = {
  name: "log",
  async send(phone, message) {
    console.info(`\n📱 [SMS:log] → ${phone}\n${message}\n`);
    return { ok: true };
  },
};

const kavenegarProvider: SmsProvider = {
  name: "kavenegar",
  async send(phone, message) {
    const apiKey = process.env.SMS_API_KEY;
    if (!apiKey) return { ok: false, error: "SMS_API_KEY is missing" };
    const url = `https://api.kavenegar.com/v1/${apiKey}/sms/send.json`;
    const params = new URLSearchParams({
      receptor: phone,
      message,
      sender: process.env.SMS_SENDER ?? "",
    });
    const response = await fetch(`${url}?${params.toString()}`, { method: "GET" });
    if (!response.ok) return { ok: false, error: `kavenegar http ${response.status}` };
    return { ok: true };
  },
};

const ghasedakProvider: SmsProvider = {
  name: "ghasedak",
  async send(phone, message) {
    const apiKey = process.env.SMS_API_KEY;
    if (!apiKey) return { ok: false, error: "SMS_API_KEY is missing" };
    const response = await fetch("https://api.ghasedak.me/v2/sms/send/simple", {
      method: "POST",
      headers: {
        apikey: apiKey,
        "Content-Type": "application/x-www-form-urlencoded",
      },
      body: new URLSearchParams({
        receptor: phone,
        message,
        linenumber: process.env.SMS_SENDER ?? "",
      }),
    });
    if (!response.ok) return { ok: false, error: `ghasedak http ${response.status}` };
    return { ok: true };
  },
};

/** True when no real SMS gateway is configured (log-only mode). */
export function isLogSmsProvider(): boolean {
  return getSmsProvider().name === "log";
}

export function getSmsProvider(): SmsProvider {
  switch (process.env.SMS_PROVIDER) {
    case "kavenegar":
      return kavenegarProvider;
    case "ghasedak":
      return ghasedakProvider;
    default:
      return logProvider;
  }
}

export async function sendSms(phone: string, message: string) {
  const provider = getSmsProvider();
  try {
    return await provider.send(phone, message);
  } catch (error) {
    console.error(`SMS send failed via ${provider.name}`, error);
    return { ok: false, error: "sms provider failure" };
  }
}

/** Convenience wrapper used by the OTP service. */
export async function sendOtp(phone: string, code: string) {
  return sendSms(phone, `کد ورود شما به زیبا تایم: ${code}`);
}
