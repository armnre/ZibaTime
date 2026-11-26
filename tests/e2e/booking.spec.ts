import { expect, test, type Page } from "@playwright/test";

const PHONE = process.env.E2E_PHONE ?? "09129998877";

/** Logs in through the real OTP flow; the code comes from the API (log SMS provider). */
async function loginWithOtp(page: Page, phone: string) {
  const response = await page.request.post("/api/auth/request-otp", { data: { phone } });
  expect(response.ok()).toBeTruthy();
  const json = (await response.json()) as { devCode?: string; phone: string };
  expect(json.devCode, "devCode must be exposed in log-SMS mode").toBeTruthy();

  const verify = await page.request.post("/api/auth/verify-otp", {
    data: { phone: json.phone, code: json.devCode },
  });
  expect(verify.ok()).toBeTruthy();
  const verified = (await verify.json()) as { isNewUser: boolean };

  if (verified.isNewUser) {
    const profile = await page.request.patch("/api/auth/profile", {
      data: { fullName: "کاربر تست E2E", email: "" },
    });
    expect(profile.ok()).toBeTruthy();
  }
}

test.describe("booking journey", () => {
  test("service → specialist → slot → coupon → payment → confirmation", async ({ page }) => {
    await loginWithOtp(page, PHONE);

    // salon page (seeded slug)
    await page.goto("/salon-mahoor");
    await expect(page.getByRole("heading", { level: 1 })).toContainText("ماهور");

    // open the booking wizard
    await page.getByRole("button", { name: /رزرو نوبت/ }).first().click();
    const dialog = page.getByRole("dialog", { name: /رزرو نوبت/ });
    await expect(dialog).toBeVisible();

    // step 1: service
    await dialog.getByRole("button", { name: /کوتاهی و حالت‌دهی مو/ }).click();
    // step 2: any specialist
    await dialog.getByRole("button", { name: /هر متخصص در دسترس/ }).click();

    // step 3: first free slot from the real availability engine
    const slot = dialog.locator("button").filter({ hasText: /^[۰-۹]{2}:[۰-۹]{2}$/ }).first();
    await expect(slot).toBeVisible({ timeout: 20_000 });
    await slot.click();
    await dialog.getByRole("button", { name: "ادامه" }).click();

    // step 4: coupon + summary
    await dialog.getByLabel("کد تخفیف").fill("WELCOME10");
    await dialog.getByRole("button", { name: /اعمال کد/ }).click();
    await expect(dialog.getByText(/تخفیف \(WELCOME10\)/)).toBeVisible();

    // pay → ZarinPal sandbox redirect (or confirmation when the gateway is unreachable)
    await dialog.getByRole("button", { name: /پرداخت|ثبت نهایی/ }).click();
    await page.waitForURL(/zarinpal\.com|\/booking\/\d+\/confirmation/, { timeout: 45_000 });

    if (/zarinpal\.com/.test(page.url())) {
      // sandbox: simulate a cancelled payment → callback → confirmation page with retry button
      const authority = page.url().split("/").pop() ?? "";
      const bookings = await page.request.get("/api/appointments");
      const list = (await bookings.json()) as { data: { appointment: { id: number } }[] };
      const latest = list.data[0].appointment.id;
      await page.goto(`/api/payments/verify?Authority=${authority}&Status=NOK&appointmentId=${latest}`);
      await expect(page).toHaveURL(/\/booking\/\d+\/confirmation\?payment=cancelled/);
      await expect(page.getByRole("button", { name: /پرداخت بیعانه/ })).toBeVisible();
    } else {
      await expect(page.getByText(/کد ورود به سالن/)).toBeVisible();
    }

    // the booking shows up in the customer dashboard
    await page.goto("/account?tab=appointments");
    await expect(page.getByText("سالن زیبایی ماهور").first()).toBeVisible();
  });

  test("double booking of the same specialist slot is rejected", async ({ page }) => {
    await loginWithOtp(page, PHONE);
    const availability = await page.request.get("/api/availability?salonId=6&serviceId=27&staffId=12&days=7");
    const payload = (await availability.json()) as { data: { days: { slots: { start: string }[] }[] } };
    const slot = payload.data.days.flatMap((day) => day.slots)[0];
    expect(slot).toBeTruthy();

    const first = await page.request.post("/api/appointments", {
      data: { salonId: 6, serviceId: 27, staffId: 12, startsAt: slot.start },
    });
    expect(first.status()).toBe(201);

    const second = await page.request.post("/api/appointments", {
      data: { salonId: 6, serviceId: 27, staffId: 12, startsAt: slot.start },
    });
    expect(second.status()).toBe(409);
  });
});
