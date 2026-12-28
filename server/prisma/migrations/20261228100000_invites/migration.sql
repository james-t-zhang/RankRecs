-- AlterTable
ALTER TABLE "User" ADD COLUMN     "inviteCode" TEXT;

-- CreateTable
CREATE TABLE "Invite" (
    "code" TEXT NOT NULL,
    "wave" INTEGER NOT NULL,
    "maxUses" INTEGER,
    "uses" INTEGER NOT NULL DEFAULT 0,
    "expiresAt" TIMESTAMP(3),
    "note" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "Invite_pkey" PRIMARY KEY ("code")
);

-- AddForeignKey
ALTER TABLE "User" ADD CONSTRAINT "User_inviteCode_fkey" FOREIGN KEY ("inviteCode") REFERENCES "Invite"("code") ON DELETE SET NULL ON UPDATE CASCADE;

