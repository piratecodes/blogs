-- CreateTable
CREATE TABLE "CustomPage" (
    "id" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "slug" TEXT NOT NULL,
    "excerpt" TEXT,
    "templateKey" TEXT NOT NULL DEFAULT 'blank',
    "sections" JSONB NOT NULL DEFAULT '[]',
    "isPublished" BOOLEAN NOT NULL DEFAULT false,
    "publishedAt" TIMESTAMP(3),
    "deletedAt" TIMESTAMP(3),
    "seoMetaTitle" TEXT,
    "seoMetaDescription" TEXT,
    "seoMetaKeywords" TEXT,
    "seoCanonicalUrl" TEXT,
    "seoOgImage" TEXT,
    "seoOgImageAlt" TEXT,
    "seoIsNoIndex" BOOLEAN NOT NULL DEFAULT false,
    "seoJsonLdSchema" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "CustomPage_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "SectionTemplate" (
    "id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "description" TEXT,
    "widgetType" TEXT NOT NULL,
    "category" TEXT NOT NULL DEFAULT 'Custom',
    "blockJson" JSONB NOT NULL,
    "createdById" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "SectionTemplate_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "CustomPage_slug_key" ON "CustomPage"("slug");

-- CreateIndex
CREATE INDEX "CustomPage_isPublished_deletedAt_createdAt_idx" ON "CustomPage"("isPublished", "deletedAt", "createdAt");

-- CreateIndex
CREATE INDEX "CustomPage_deletedAt_createdAt_idx" ON "CustomPage"("deletedAt", "createdAt");

-- CreateIndex
CREATE INDEX "SectionTemplate_widgetType_createdAt_idx" ON "SectionTemplate"("widgetType", "createdAt");

-- CreateIndex
CREATE INDEX "SectionTemplate_createdAt_idx" ON "SectionTemplate"("createdAt");
