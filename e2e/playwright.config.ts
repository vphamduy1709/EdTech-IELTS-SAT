import { defineConfig, devices } from "@playwright/test";

const baseURL = process.env.PLAYWRIGHT_BASE_URL ?? "http://127.0.0.1:4173";

export default defineConfig({
  testDir: "./tests",
  fullyParallel: true,
  workers: 2,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 2 : 0,
  reporter: process.env.CI ? [["github"], ["html", { open: "never" }]] : "html",
  use: {
    baseURL,
    viewport: { width: 1280, height: 720 },
    trace: "on-first-retry",
    screenshot: "only-on-failure",
  },
  projects: [
    {
      name: "chromium",
      use: { ...devices["Desktop Chrome"], viewport: { width: 1280, height: 720 } },
    },
    {
      name: "firefox",
      use: { ...devices["Desktop Firefox"], viewport: { width: 1280, height: 720 } },
    },
    ...(process.env.PLAYWRIGHT_EDGE === "1" ? [{
      name: "edge",
      use: { ...devices["Desktop Edge"], channel: "msedge", viewport: { width: 1280, height: 720 } },
    }] : []),
  ],
  webServer: process.env.PLAYWRIGHT_BASE_URL
    ? undefined
    : [{
        command: "npm --prefix ../backend start",
        url: "http://127.0.0.1:4000/health",
        env: { PORT: "4000", CORS_ORIGIN: new URL(baseURL).origin },
        // Luôn dùng API do suite khởi chạy, tránh nối nhầm DB của server dev đang mở.
        reuseExistingServer: false,
        timeout: 60_000,
      }, {
        command: "npm --prefix ../frontend run preview -- --host 127.0.0.1 --port 4173 --strictPort",
        url: "http://127.0.0.1:4173",
        reuseExistingServer: false,
        timeout: 60_000,
      }],
});
