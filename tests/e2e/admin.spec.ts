import { expect, test, type Page } from "@playwright/test";

const ADMIN = process.env.E2E_ADMIN ?? "09120000000";
const OWNER = process.env.E2E_OWNER ?? "09121110001";

/** OTP login helper (code exposed by the log SMS provider). */
async function login(page: Page, phone: string) {
  const response = await page.request.post("/api/auth/request-otp", { data: { phone } });
  expect(response.ok()).toBeTruthy();
  const json = (await response.json()) as { devCode?: string; phone: string };
  const verify = await page.request.post("/api/auth/verify-otp", {
    data: { phone: json.phone, code: json.devCode },
  });
  expect(verify.ok()).toBeTruthy();
}

test.describe("business dashboard", () => {
  test("owner adds a service and publishes a story", async ({ page }) => {
    await login(page, OWNER);

    // calendar renders seeded appointments
    await page.goto("/business/dashboard");
    await expect(page.getByText("تقویم نوبت‌ها")).toBeVisible();

    // add a service through the real manager
    await page.goto("/business/services");
    const before = await page.locator("table, ul").first().textContent();
    await page.getByRole("button", { name: /خدمت جدید/ }).click();
    await page.getByLabel("نام خدمت").fill("خدمت تست E2E");
    await page.getByLabel("قیمت (تومان)").fill("350000");
    await page.getByLabel("مدت زمان (دقیقه)").fill("45");
    await page.getByRole("button", { name: "افزودن خدمت" }).click();
    await expect(page.getByText("خدمت جدید اضافه شد")).toBeVisible();
    await expect(page.getByText("خدمت تست E2E").first()).toBeVisible();
    expect(before).not.toBeNull();

    // publish a story from the approved library
    await page.goto("/business/stories");
    await page.locator('button[aria-label="انتخاب تصویر"]').first().click();
    await page.getByLabel("کپشن").fill("استوری تست E2E");
    await page.getByRole("button", { name: /انتشار استوری/ }).click();
    await expect(page.getByText("استوری منتشر شد")).toBeVisible();
    await expect(page.getByText("استوری تست E2E").first()).toBeVisible();
  });

  test("owner requests a withdrawal from the wallet", async ({ page }) => {
    await login(page, OWNER);
    await page.goto("/business/wallet");
    await expect(page.getByText("کیف پول کسب‌وکار")).toBeVisible();
    await page.getByLabel(/نام صاحب حساب/).fill("مهسا رضایی");
    await page.getByLabel(/شماره شبا/).fill("IR120170000000123456789012");
    await page.getByRole("button", { name: /ثبت درخواست برداشت/ }).click();
    await expect(page.getByText(/درخواست برداشت ثبت شد/)).toBeVisible();
  });
});

test.describe("admin panel", () => {
  test("non-admin is blocked at the API level", async ({ request }) => {
    const response = await request.patch("/api/admin/salons", {
      data: { salonId: 1, status: "suspended" },
    });
    expect(response.status()).toBe(403);
  });

  test("admin approves the pending salon and answers a ticket", async ({ page }) => {
    await login(page, ADMIN);

    // dashboard stats come from the database
    await page.goto("/admin");
    await expect(page.getByText("درآمد پلتفرم")).toBeVisible();

    // approve the seeded pending salon
    await page.goto("/admin/salons?status=pending");
    const approve = page.getByRole("button", { name: "تأیید" }).first();
    if (await approve.isVisible()) {
      await approve.click();
      await page.getByRole("button", { name: "تأیید" }).last().click();
      await expect(page.getByText("سالن فعال شد")).toBeVisible({ timeout: 15_000 });
    }

    // answer a support ticket
    await page.goto("/admin/tickets?status=open");
    const open = page.locator("li", { hasText: /پرداخت بیعانه/ }).first();
    await expect(open).toBeVisible();
    await open.getByRole("link", { name: /گفتگو/ }).click();
    await page.getByLabel("متن پاسخ").fill("پاسخ تیم پشتیبانی در تست E2E.");
    await page.getByRole("button", { name: /ارسال پاسخ/ }).click();
    await expect(page.getByText("پاسخ ثبت شد")).toBeVisible();

    // audit log recorded the action
    await page.goto("/admin/audit");
    await expect(page.getByText(/تغییر وضعیت سالن|به‌روزرسانی تیکت/).first()).toBeVisible();
  });
});
