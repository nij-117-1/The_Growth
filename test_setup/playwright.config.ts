import { defineConfig, devices } from "@playwright/test";
import { BASE_URL } from "./e2e/support/constants.mjs";

// One shared server (started with scripts/start-app.mjs) serves every spec. Each spec signs in as
// its own fake account, so parallel workers never share data.
export default defineConfig({
  testDir: "./e2e/specs",
  fullyParallel: true,
  workers: 4,
  retries: 0,
  timeout: 60_000,
  expect: { timeout: 10_000 },
  reporter: [["list"]],
  // Each run writes to its own folder, so parallel runs do not delete each other's trace files.
  outputDir: `/tmp/opencode/pw-results/${process.pid}`,
  use: {
    baseURL: BASE_URL,
    trace: "retain-on-failure",
    screenshot: "only-on-failure",
    // en-US matches the server's default locale. A different browser locale makes date text differ
    // between server and browser, which causes React hydration error #418 (an app bug, see report).
    locale: "en-US",
  },
  projects: [{ name: "chromium", use: { ...devices["Desktop Chrome"] } }],
  webServer: {
    command: "node scripts/start-app.mjs",
    url: BASE_URL,
    reuseExistingServer: true,
    timeout: 180_000,
  },
});
