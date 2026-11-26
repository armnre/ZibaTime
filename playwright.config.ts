import { defineConfig, devices } from "@playwright/test";

/**
 * E2E: full booking journey against a running app.
 *   1) npm run build && npm run start   (or `npm run dev`)
 *   2) npm run test:e2e
 * The OTP is read from the API response (`devCode`), which is only exposed while
 * the log-based SMS provider is active (no SMS_PROVIDER configured).
 */
export default defineConfig({
  testDir: "./tests/e2e",
  timeout: 90_000,
  retries: 0,
  use: {
    baseURL: process.env.E2E_BASE_URL ?? "http://localhost:3000",
    locale: "fa-IR",
    trace: "retain-on-failure",
  },
  projects: [{ name: "chromium", use: { ...devices["Desktop Chrome"] } }],
});
