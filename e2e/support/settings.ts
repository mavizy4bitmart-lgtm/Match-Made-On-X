import { existsSync } from "node:fs";

// CI has no .env file and sets real variables instead.
if (existsSync(".env")) {
  process.loadEnvFile(".env");
}

// Not 3000, so tests can run while `npm run dev` is open.
export const PORT = "3100";
export const BASE_URL = `http://localhost:${PORT}`;

/** A separate database on the same server, so tests never touch development data. */
export const DATABASE_URL = separateDatabaseUrl("_e2e");

export function separateDatabaseUrl(suffix: string): string {
  if (!process.env.DATABASE_URL) {
    throw new Error("DATABASE_URL is missing. Run: cp .env.example .env");
  }
  const url = new URL(process.env.DATABASE_URL);
  url.pathname += suffix;
  return url.href;
}
