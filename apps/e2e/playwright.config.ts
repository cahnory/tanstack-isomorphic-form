import { defineConfig, devices } from "@playwright/test";

const port = 4173;

export default defineConfig({
  forbidOnly: Boolean(process.env.CI),
  fullyParallel: true,
  projects: [
    // Every scenario runs twice: enhanced by JavaScript, and as a plain HTML form.
    { name: "js", use: { ...devices["Desktop Chrome"], javaScriptEnabled: true } },
    { name: "no-js", use: { ...devices["Desktop Chrome"], javaScriptEnabled: false } },
  ],
  reporter: process.env.CI ? [["github"], ["list"]] : "list",
  retries: process.env.CI ? 1 : 0,
  testDir: "tests",
  use: { baseURL: `http://localhost:${port}`, trace: "retain-on-failure" },
  webServer: {
    command: "pnpm build && pnpm preview",
    reuseExistingServer: !process.env.CI,
    url: `http://localhost:${port}`,
  },
});
