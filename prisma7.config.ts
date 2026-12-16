import { existsSync } from "node:fs";
import { defineConfig } from "prisma/config";

// Prisma 7 doesn't load .env itself. CI has no .env file and sets real variables instead.
if (existsSync(".env")) {
  process.loadEnvFile(".env");
}

export default defineConfig({
  schema: "prisma/schema.prisma",
  migrations: {
    path: "prisma/migrations",
  },
  datasource: {
    // Not Prisma's env() helper: that throws when unset, which would break
    // `prisma generate` during `npm install` before .env exists.
    url: process.env.DATABASE_URL,
  },
});
