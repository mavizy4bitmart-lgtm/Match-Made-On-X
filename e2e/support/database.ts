import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "../../src/generated/prisma/client";
import { DATABASE_URL } from "./settings";

async function withDb<T>(work: (db: PrismaClient) => Promise<T>): Promise<T> {
  const db = new PrismaClient({
    adapter: new PrismaPg({ connectionString: DATABASE_URL }),
  });
  try {
    return await work(db);
  } finally {
    await db.$disconnect();
  }
}

export function findUser(email: string) {
  return withDb((db) =>
    db.user.findUnique({
      where: { email },
      include: { sessions: true, accounts: true },
    }),
  );
}

/** Stands in for waiting 1 or 24 hours. Returns how long the links had left, in minutes. */
export function expireLinks(email: string): Promise<number[]> {
  return withDb(async (db) => {
    const { id } = await db.user.findUniqueOrThrow({ where: { email } });
    const where = { value: { in: [id, `verify-email:${id}`] } };
    const links = await db.verification.findMany({ where });
    await db.verification.updateMany({
      where,
      data: { expiresAt: new Date(Date.now() - 1000) },
    });
    return links.map((link) =>
      Math.round((link.expiresAt.getTime() - Date.now()) / 60_000),
    );
  });
}
