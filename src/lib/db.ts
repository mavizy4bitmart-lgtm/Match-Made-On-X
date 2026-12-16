import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "@/generated/prisma/client";
import { parseEnv } from "@/lib/env";

const globalForDb = globalThis as typeof globalThis & { db?: PrismaClient };

function createClient(): PrismaClient {
  const { DATABASE_URL } = parseEnv(process.env);
  return new PrismaClient({
    adapter: new PrismaPg({ connectionString: DATABASE_URL }),
  });
}

export const db = globalForDb.db ?? createClient();

// The dev server reloads modules on every edit. Reusing one client stops each
// reload from opening another set of database connections.
if (process.env.NODE_ENV !== "production") {
  globalForDb.db = db;
}
