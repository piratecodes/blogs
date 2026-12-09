-- AlterTable
ALTER TABLE "AdminSession"
  ADD COLUMN IF NOT EXISTS "previousTokenHash" TEXT,
  ADD COLUMN IF NOT EXISTS "rotationCount" INTEGER NOT NULL DEFAULT 0,
  ADD COLUMN IF NOT EXISTS "rotatedAt" TIMESTAMP(3),
  ADD COLUMN IF NOT EXISTS "expiresAt" TIMESTAMP(3),
  ADD COLUMN IF NOT EXISTS "revokedReason" TEXT;

-- Hash any existing plaintext JWT tokens at rest and backfill 7-day expiry
UPDATE "AdminSession"
SET
  "token" = encode(sha256(convert_to("token", 'UTF8')), 'hex'),
  "expiresAt" = COALESCE("expiresAt", "lastActive" + INTERVAL '7 days')
WHERE "token" LIKE '%.%.%';

UPDATE "AdminSession"
SET "expiresAt" = "lastActive" + INTERVAL '7 days'
WHERE "expiresAt" IS NULL;

-- CreateIndex
CREATE UNIQUE INDEX IF NOT EXISTS "AdminSession_previousTokenHash_key" ON "AdminSession"("previousTokenHash");

-- CreateIndex
CREATE INDEX IF NOT EXISTS "AdminSession_expiresAt_idx" ON "AdminSession"("expiresAt");
