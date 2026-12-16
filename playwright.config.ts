import { defineConfig, devices } from "@playwright/test";
import { BASE_URL, DATABASE_URL, PORT } from "./e2e/support/settings";

const isCI = Boolean(process.env.CI);

export default defineConfig({
  testDir: "./e2e",
  globalSetup: "./e2e/support/global-setup.ts",
  fullyParallel: true,
  forbidOnly: isCI,
  retries: isCI ? 2 : 0,
  reporter: isCI ? [["github"], ["html", { open: "never" }]] : "list",
  use: {
    baseURL: BASE_URL,
    trace: "on-first-retry",
  },
  projects: [{ name: "chromium", use: { ...devices["Desktop Chrome"] } }],
  webServer: {
    // Tests the production build, which CI has already made. `migrate deploy`
    // creates the test database if it doesn't exist.
    command: `npx prisma migrate deploy && ${isCI ? "" : "npm run build && "}npm run start`,
    url: BASE_URL,
    env: {
      PORT,
      DATABASE_URL,
      BETTER_AUTH_URL: BASE_URL,
      EMAIL_TRANSPORT: "file",
    },
    timeout: 180_000,
    // A server started any other way would use the wrong database and settings.
    reuseExistingServer: false,
  },
});
