-- CreateEnum
CREATE TYPE "gender" AS ENUM ('WOMAN', 'MAN', 'NON_BINARY');

-- CreateEnum
CREATE TYPE "relationship_history" AS ENUM ('NEVER_MARRIED', 'DIVORCED', 'WIDOWED');

-- CreateEnum
CREATE TYPE "wants_children" AS ENUM ('YES', 'NO', 'OPEN');

-- CreateEnum
CREATE TYPE "willing_to_relocate" AS ENUM ('YES', 'NO', 'MAYBE');

-- CreateEnum
CREATE TYPE "education" AS ENUM ('SOME_SCHOOL', 'SECONDARY', 'VOCATIONAL', 'SOME_UNIVERSITY', 'BACHELOR', 'MASTER', 'DOCTORATE', 'OTHER');

-- CreateEnum
CREATE TYPE "faith" AS ENUM ('AGNOSTIC', 'ATHEIST', 'BAHAI', 'BUDDHIST', 'CHRISTIAN', 'HINDU', 'JAIN', 'JEWISH', 'MUSLIM', 'NOT_RELIGIOUS', 'PAGAN', 'SHINTO', 'SIKH', 'SPIRITUAL', 'TAOIST', 'TRADITIONAL', 'ZOROASTRIAN', 'OTHER');

-- CreateEnum
CREATE TYPE "faith_importance" AS ENUM ('NOT_IMPORTANT', 'SOMEWHAT', 'VERY');

-- CreateTable
CREATE TABLE "profile" (
    "userId" TEXT NOT NULL,
    "createdAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMPTZ(3) NOT NULL,
    "displayName" TEXT,
    "gender" "gender",
    "country" CHAR(2),
    "city" TEXT,
    "languages" TEXT[] DEFAULT ARRAY[]::TEXT[],
    "relationshipHistory" "relationship_history",
    "hasChildren" BOOLEAN,
    "wantsChildren" "wants_children",
    "willingToRelocate" "willing_to_relocate",
    "education" "education",
    "occupation" TEXT,
    "aboutMe" TEXT,
    "lookingFor" TEXT,
    "acceptedCountries" TEXT[] DEFAULT ARRAY[]::TEXT[],
    "acceptedLanguages" TEXT[] DEFAULT ARRAY[]::TEXT[],
    "acceptedRelationshipHistories" "relationship_history"[] DEFAULT ARRAY[]::"relationship_history"[],
    "acceptedHasChildren" BOOLEAN,
    "acceptedWantsChildren" "wants_children"[] DEFAULT ARRAY[]::"wants_children"[],
    "acceptedWillingToRelocate" "willing_to_relocate"[] DEFAULT ARRAY[]::"willing_to_relocate"[],

    CONSTRAINT "profile_pkey" PRIMARY KEY ("userId")
);

-- CreateTable
CREATE TABLE "profile_seeking" (
    "userId" TEXT NOT NULL,
    "genders" "gender"[],
    "consentedAt" TIMESTAMPTZ(3) NOT NULL,
    "consentVersion" TEXT NOT NULL,

    CONSTRAINT "profile_seeking_pkey" PRIMARY KEY ("userId")
);

-- CreateTable
CREATE TABLE "profile_faith" (
    "userId" TEXT NOT NULL,
    "faith" "faith",
    "faithOther" TEXT,
    "importance" "faith_importance",
    "acceptedFaiths" "faith"[] DEFAULT ARRAY[]::"faith"[],
    "consentedAt" TIMESTAMPTZ(3) NOT NULL,
    "consentVersion" TEXT NOT NULL,

    CONSTRAINT "profile_faith_pkey" PRIMARY KEY ("userId")
);

-- AddForeignKey
ALTER TABLE "profile" ADD CONSTRAINT "profile_userId_fkey" FOREIGN KEY ("userId") REFERENCES "user"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "profile_seeking" ADD CONSTRAINT "profile_seeking_userId_fkey" FOREIGN KEY ("userId") REFERENCES "profile"("userId") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "profile_faith" ADD CONSTRAINT "profile_faith_userId_fkey" FOREIGN KEY ("userId") REFERENCES "profile"("userId") ON DELETE CASCADE ON UPDATE CASCADE;
