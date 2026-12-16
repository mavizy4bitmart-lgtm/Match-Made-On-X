-- CreateTable
CREATE TABLE "match" (
    "id" TEXT NOT NULL,
    "firstUserId" TEXT NOT NULL,
    "secondUserId" TEXT NOT NULL,
    "createdAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "closedAt" TIMESTAMPTZ(3),
    "messageCount" INTEGER NOT NULL DEFAULT 0,
    "firstReadUpTo" INTEGER NOT NULL DEFAULT 0,
    "secondReadUpTo" INTEGER NOT NULL DEFAULT 0,

    CONSTRAINT "match_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "message" (
    "matchId" TEXT NOT NULL,
    "number" INTEGER NOT NULL,
    "senderId" TEXT NOT NULL,
    "body" TEXT NOT NULL,
    "sentAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "message_pkey" PRIMARY KEY ("matchId","number")
);

-- CreateIndex
CREATE INDEX "match_secondUserId_idx" ON "match"("secondUserId");

-- CreateIndex
CREATE UNIQUE INDEX "match_firstUserId_secondUserId_key" ON "match"("firstUserId", "secondUserId");

-- CreateIndex
CREATE INDEX "message_senderId_idx" ON "message"("senderId");

-- AddForeignKey
ALTER TABLE "match" ADD CONSTRAINT "match_firstUserId_fkey" FOREIGN KEY ("firstUserId") REFERENCES "user"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "match" ADD CONSTRAINT "match_secondUserId_fkey" FOREIGN KEY ("secondUserId") REFERENCES "user"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "message" ADD CONSTRAINT "message_matchId_fkey" FOREIGN KEY ("matchId") REFERENCES "match"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "message" ADD CONSTRAINT "message_senderId_fkey" FOREIGN KEY ("senderId") REFERENCES "user"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- The rest is written by hand: Prisma can't express it.

-- Without one fixed order, two people could have two matches. "C" compares the
-- characters' codes, as JavaScript does in `pairOf`; other orders vary by language.
ALTER TABLE "match" ADD CONSTRAINT "match_users_in_order" CHECK ("firstUserId" COLLATE "C" < "secondUserId" COLLATE "C");

-- People who already like each other keep their match, dated by the second like.
INSERT INTO "match" ("id", "firstUserId", "secondUserId", "createdAt")
SELECT
    gen_random_uuid()::text,
    mine."userId",
    mine."candidateId",
    COALESCE(GREATEST(mine."decidedAt", theirs."decidedAt"), CURRENT_TIMESTAMP)
FROM "suggestion" AS mine
JOIN "suggestion" AS theirs
    ON theirs."userId" = mine."candidateId" AND theirs."candidateId" = mine."userId"
WHERE mine."decision" = 'LIKED'
    AND theirs."decision" = 'LIKED'
    AND mine."userId" COLLATE "C" < mine."candidateId" COLLATE "C";
