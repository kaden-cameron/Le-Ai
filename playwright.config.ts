import { defineConfig, devices } from "@playwright/test";

// Uses an installed Chrome if CHROME_PATH is set; otherwise Playwright's own browser (`npx playwright install chromium`).
const executablePath = process.env.CHROME_PATH || undefined;
const PORT = Number(process.env.E2E_PORT ?? 3100);

export default defineConfig({
  testDir: "tests/e2e",
  timeout: 120_000,
  fullyParallel: false,
  workers: 1,
  reporter: [["list"]],
  use: { baseURL: `http://localhost:${PORT}`, launchOptions: { executablePath }, screenshot: "only-on-failure" },
  projects: [
    { name: "desktop", use: { ...devices["Desktop Chrome"], viewport: { width: 1280, height: 900 } } },
    { name: "celular", use: { ...devices["Pixel 7"], browserName: "chromium" } },
  ],
  webServer: {
    command: `npx next start -p ${PORT}`,
    port: PORT,
    reuseExistingServer: false,
    timeout: 60_000,
    env: { AI_PROVIDER: "none", LPM_TMP_DIR: process.env.LPM_TMP_DIR ?? "" },
  },
});
