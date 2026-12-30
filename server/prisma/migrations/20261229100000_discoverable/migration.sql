-- Players lookups show "On RankRecs" only for users who opt in.
ALTER TABLE "User" ADD COLUMN "discoverable" BOOLEAN NOT NULL DEFAULT false;
