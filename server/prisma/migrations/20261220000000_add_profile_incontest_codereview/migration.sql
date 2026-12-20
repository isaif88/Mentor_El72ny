-- AlterTable
ALTER TABLE "User" ADD COLUMN     "academicYear" TEXT,
ADD COLUMN     "avatar" TEXT,
ADD COLUMN     "avatarPreset" TEXT,
ADD COLUMN     "bio" TEXT,
ADD COLUMN     "city" TEXT,
ADD COLUMN     "githubUrl" TEXT,
ADD COLUMN     "inContest" BOOLEAN NOT NULL DEFAULT false,
ADD COLUMN     "inContestId" INTEGER,
ADD COLUMN     "inContestName" TEXT,
ADD COLUMN     "inContestUpdatedAt" TIMESTAMP(3),
ADD COLUMN     "linkedinUrl" TEXT,
ADD COLUMN     "major" TEXT,
ADD COLUMN     "phone" TEXT,
ADD COLUMN     "telegram" TEXT,
ADD COLUMN     "university" TEXT,
ADD COLUMN     "username" TEXT;

-- CreateTable
CREATE TABLE "CodeReview" (
    "id" TEXT NOT NULL,
    "authorId" TEXT NOT NULL,
    "contestId" INTEGER NOT NULL,
    "problemIndex" TEXT NOT NULL,
    "problemName" TEXT,
    "code" TEXT NOT NULL,
    "notes" TEXT,
    "status" TEXT NOT NULL DEFAULT 'OPEN',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "CodeReview_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "CodeReviewComment" (
    "id" TEXT NOT NULL,
    "reviewId" TEXT NOT NULL,
    "mentorId" TEXT NOT NULL,
    "comment" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "CodeReviewComment_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "User_username_key" ON "User"("username");

-- CreateIndex
CREATE INDEX "CodeReview_authorId_idx" ON "CodeReview"("authorId");

-- CreateIndex
CREATE INDEX "CodeReview_createdAt_idx" ON "CodeReview"("createdAt");

-- CreateIndex
CREATE INDEX "CodeReviewComment_reviewId_idx" ON "CodeReviewComment"("reviewId");

-- CreateIndex
CREATE INDEX "CodeReviewComment_mentorId_idx" ON "CodeReviewComment"("mentorId");

-- AddForeignKey
ALTER TABLE "CodeReview" ADD CONSTRAINT "CodeReview_authorId_fkey" FOREIGN KEY ("authorId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "CodeReviewComment" ADD CONSTRAINT "CodeReviewComment_reviewId_fkey" FOREIGN KEY ("reviewId") REFERENCES "CodeReview"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "CodeReviewComment" ADD CONSTRAINT "CodeReviewComment_mentorId_fkey" FOREIGN KEY ("mentorId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;
