-- DropIndex
DROP INDEX "BlogPost_categoryId_isPublished_createdAt_idx";

-- DropIndex
DROP INDEX "BlogPost_isPublished_isFeatured_createdAt_idx";

-- DropIndex
DROP INDEX "Category_isActive_sortOrder_idx";

-- DropIndex
DROP INDEX "Service_isPublished_sortOrder_idx";

-- AlterTable
ALTER TABLE "BlogPost" ADD COLUMN     "deletedAt" TIMESTAMP(3),
ADD COLUMN     "scheduledAt" TIMESTAMP(3);

-- AlterTable
ALTER TABLE "Category" ADD COLUMN     "deletedAt" TIMESTAMP(3);

-- AlterTable
ALTER TABLE "Service" ADD COLUMN     "deletedAt" TIMESTAMP(3);

-- CreateTable
CREATE TABLE "MediaAsset" (
    "id" TEXT NOT NULL,
    "url" TEXT NOT NULL,
    "publicId" TEXT,
    "resourceType" TEXT NOT NULL DEFAULT 'image',
    "folder" TEXT NOT NULL DEFAULT 'media',
    "filename" TEXT,
    "mimeType" TEXT,
    "bytes" INTEGER,
    "width" INTEGER,
    "height" INTEGER,
    "alt" TEXT,
    "uploadedById" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "MediaAsset_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "RedirectRule" (
    "id" TEXT NOT NULL,
    "sourcePath" TEXT NOT NULL,
    "destinationUrl" TEXT NOT NULL,
    "statusCode" INTEGER NOT NULL DEFAULT 301,
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "hitCount" INTEGER NOT NULL DEFAULT 0,
    "note" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "RedirectRule_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "MediaAsset_url_key" ON "MediaAsset"("url");

-- CreateIndex
CREATE INDEX "MediaAsset_resourceType_createdAt_idx" ON "MediaAsset"("resourceType", "createdAt");

-- CreateIndex
CREATE INDEX "MediaAsset_folder_createdAt_idx" ON "MediaAsset"("folder", "createdAt");

-- CreateIndex
CREATE UNIQUE INDEX "RedirectRule_sourcePath_key" ON "RedirectRule"("sourcePath");

-- CreateIndex
CREATE INDEX "RedirectRule_sourcePath_isActive_idx" ON "RedirectRule"("sourcePath", "isActive");

-- CreateIndex
CREATE INDEX "BlogPost_categoryId_isPublished_deletedAt_createdAt_idx" ON "BlogPost"("categoryId", "isPublished", "deletedAt", "createdAt");

-- CreateIndex
CREATE INDEX "BlogPost_isPublished_isFeatured_deletedAt_createdAt_idx" ON "BlogPost"("isPublished", "isFeatured", "deletedAt", "createdAt");

-- CreateIndex
CREATE INDEX "BlogPost_isPublished_deletedAt_scheduledAt_idx" ON "BlogPost"("isPublished", "deletedAt", "scheduledAt");

-- CreateIndex
CREATE INDEX "Category_isActive_deletedAt_sortOrder_idx" ON "Category"("isActive", "deletedAt", "sortOrder");

-- CreateIndex
CREATE INDEX "Service_isPublished_deletedAt_sortOrder_idx" ON "Service"("isPublished", "deletedAt", "sortOrder");
