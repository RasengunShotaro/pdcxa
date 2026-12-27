import { defineConfig, devices } from "playwright/test";
import { APP_URL } from "./e2e/support/environment";

export default defineConfig({
  testDir: "./e2e",
  outputDir: "./.wrangler/e2e/results",
  globalSetup: "./e2e/support/global-setup.ts",
  forbidOnly: true,
  retries: 0,
  workers: 3,
  fullyParallel: true,
  timeout: 90_000,
  expect: { timeout: 15_000 },
  reporter: [["list"]],
  use: {
    ...devices["Desktop Chrome"],
    baseURL: APP_URL,
    locale: "ja-JP",
    timezoneId: "Asia/Tokyo",
    trace: "retain-on-failure",
    screenshot: "only-on-failure",
    launchOptions: {
      args: [
        "--use-mock-keychain",
        "--password-store=basic",
        "--use-angle=metal",
        "--host-resolver-rules=MAP * ~NOTFOUND , EXCLUDE localhost",
      ],
    },
  },
});
