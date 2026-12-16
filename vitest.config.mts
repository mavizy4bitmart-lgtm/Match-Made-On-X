import { defineConfig } from "vitest/config";

export default defineConfig({
  resolve: { tsconfigPaths: true },
  test: {
    environment: "node",
    // Keeps Vitest away from the Playwright tests in e2e/.
    include: ["{src,prisma}/**/*.test.{ts,tsx}"],
  },
});
