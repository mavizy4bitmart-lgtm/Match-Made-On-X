import { defineConfig } from "@playwright/test";
import { separateDatabaseUrl } from "./e2e/support/settings";

// Not 3000 or 3100, so this can run beside `npm run dev` and the browser tests.
const PORT = "3200";
const BASE_URL = `http://localhost:${PORT}`;

// Saves the README's screenshots: `npm run screenshots`. Not part of the tests.
export default defineConfig({
  testDir: "./e2e",
  testMatch: "screenshots.ts",
  reporter: "list",
  workers: 1,
  use: {
    baseURL: BASE_URL,
    colorScheme: "light",
    locale: "en-GB",
    timezoneId: "UTC",
  },
  webServer: {
    // Starts from an empty database of its own, so the pictures can only ever
    // show demo people.
    command: "npm run demo:reset && npm run build && npm run start",
    url: BASE_URL,
    env: {
      PORT,
      DATABASE_URL: separateDatabaseUrl("_screenshots"),
      BETTER_AUTH_URL: BASE_URL,
      EMAIL_TRANSPORT: "console",
    },
    timeout: 240_000,
    reuseExistingServer: false,
  },
});
