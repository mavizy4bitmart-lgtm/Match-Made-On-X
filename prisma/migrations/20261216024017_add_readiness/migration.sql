-- CreateEnum
CREATE TYPE "current_status" AS ENUM ('SINGLE', 'SEPARATED', 'OTHER');

-- CreateEnum
CREATE TYPE "relationship_goal" AS ENUM ('MARRIAGE', 'LONG_TERM', 'NOT_SURE');

-- CreateEnum
CREATE TYPE "marriage_timeline" AS ENUM ('WITHIN_1_YEAR', 'ONE_TO_TWO_YEARS', 'TWO_TO_THREE_YEARS', 'NO_SET_TIMELINE');

-- CreateEnum
CREATE TYPE "family_involvement" AS ENUM ('NOT_INVOLVED', 'SOMEWHAT', 'VERY');

-- CreateEnum
CREATE TYPE "premarital_counseling" AS ENUM ('YES', 'NO', 'MAYBE');

-- CreateTable
CREATE TABLE "readiness" (
    "userId" TEXT NOT NULL,
    "currentStatus" "current_status" NOT NULL,
    "relationshipGoal" "relationship_goal" NOT NULL,
    "marriageTimeline" "marriage_timeline" NOT NULL,
    "readyForExclusivity" BOOLEAN NOT NULL,
    "familyInvolvement" "family_involvement" NOT NULL,
    "premaritalCounseling" "premarital_counseling" NOT NULL,
    "acceptsStandards" BOOLEAN NOT NULL,
    "answeredAt" TIMESTAMPTZ(3) NOT NULL,

    CONSTRAINT "readiness_pkey" PRIMARY KEY ("userId")
);

-- AddForeignKey
ALTER TABLE "readiness" ADD CONSTRAINT "readiness_userId_fkey" FOREIGN KEY ("userId") REFERENCES "user"("id") ON DELETE CASCADE ON UPDATE CASCADE;
