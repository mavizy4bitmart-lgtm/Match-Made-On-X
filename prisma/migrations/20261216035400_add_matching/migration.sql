-- CreateEnum
CREATE TYPE "search_area" AS ENUM ('MY_COUNTRY', 'MY_REGION', 'ANYWHERE');

-- CreateEnum
CREATE TYPE "decision" AS ENUM ('LIKED', 'PASSED');

-- AlterTable
ALTER TABLE "profile" ADD COLUMN     "ageMax" INTEGER,
ADD COLUMN     "ageMin" INTEGER,
ADD COLUMN     "searchArea" "search_area";

-- AlterTable
ALTER TABLE "profile_faith" ADD COLUMN     "displayConsentVersion" TEXT,
ADD COLUMN     "displayConsentedAt" TIMESTAMPTZ(3);

-- CreateTable
CREATE TABLE "suggestion" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "candidateId" TEXT NOT NULL,
    "suggestedOn" DATE NOT NULL,
    "decision" "decision",
    "decidedAt" TIMESTAMPTZ(3),

    CONSTRAINT "suggestion_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "suggestion_candidateId_idx" ON "suggestion"("candidateId");

-- CreateIndex
CREATE UNIQUE INDEX "suggestion_userId_candidateId_key" ON "suggestion"("userId", "candidateId");

-- AddForeignKey
ALTER TABLE "suggestion" ADD CONSTRAINT "suggestion_userId_fkey" FOREIGN KEY ("userId") REFERENCES "user"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "suggestion" ADD CONSTRAINT "suggestion_candidateId_fkey" FOREIGN KEY ("candidateId") REFERENCES "user"("id") ON DELETE CASCADE ON UPDATE CASCADE;
