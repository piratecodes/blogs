-- AlterTable
ALTER TABLE "BlogPost" ADD COLUMN IF NOT EXISTS "publishedAt" TIMESTAMP(3);

-- Backfill publishedAt for existing published posts
UPDATE "BlogPost" SET "publishedAt" = "createdAt" WHERE "isPublished" = true AND "publishedAt" IS NULL;

-- CreateIndex
CREATE INDEX IF NOT EXISTS "AdminSession_userId_isRevoked_lastActive_idx" ON "AdminSession"("userId", "isRevoked", "lastActive");

-- CreateIndex
CREATE INDEX IF NOT EXISTS "ActivityLog_createdAt_idx" ON "ActivityLog"("createdAt");

-- CreateIndex
CREATE INDEX IF NOT EXISTS "BlogPost_deletedAt_createdAt_idx" ON "BlogPost"("deletedAt", "createdAt");

-- CreateIndex
CREATE INDEX IF NOT EXISTS "BlogPost_authorId_idx" ON "BlogPost"("authorId");

-- CreateIndex
CREATE INDEX IF NOT EXISTS "BlogPost_namecardId_idx" ON "BlogPost"("namecardId");

-- CreateIndex
CREATE INDEX IF NOT EXISTS "Lead_status_createdAt_idx" ON "Lead"("status", "createdAt");

-- CreateIndex
CREATE INDEX IF NOT EXISTS "Lead_createdAt_idx" ON "Lead"("createdAt");

-- CreateIndex
CREATE INDEX IF NOT EXISTS "MediaAsset_createdAt_idx" ON "MediaAsset"("createdAt");

-- CreateIndex
CREATE INDEX IF NOT EXISTS "RedirectRule_isActive_idx" ON "RedirectRule"("isActive");

-- CreateIndex
CREATE INDEX IF NOT EXISTS "RedirectRule_createdAt_idx" ON "RedirectRule"("createdAt");
