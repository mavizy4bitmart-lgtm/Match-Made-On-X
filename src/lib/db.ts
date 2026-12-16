import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "@/generated/prisma/client";
import { parseEnv } from "@/lib/env";

const globalForDb = globalThis as typeof globalThis & { db?: PrismaClient };

function createClient(): PrismaClient {
  const { DATABASE_URL } = parseEnv(process.env);
  return new PrismaClient({
    adapter: new PrismaPg({ connectionString: DATABASE_URL }),
    // Longer formats quote the query's values, which would put personal data in logs.
    errorFormat: "minimal",
  });
}

/**
 * Created on first use, not on import: builds import every page, and they
 * shouldn't need real settings. Kept on `globalThis` because the dev server
 * reloads modules on every edit, and each reload would open new connections.
 */
export function getDb(): PrismaClient {
  return (globalForDb.db ??= createClient());
}
