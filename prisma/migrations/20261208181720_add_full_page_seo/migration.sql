-- AlterTable
ALTER TABLE "Category" ADD COLUMN     "seoCanonicalUrl" TEXT,
ADD COLUMN     "seoIsNoIndex" BOOLEAN NOT NULL DEFAULT false,
ADD COLUMN     "seoJsonLdSchema" TEXT,
ADD COLUMN     "seoMetaKeywords" TEXT,
ADD COLUMN     "seoOgImage" TEXT,
ADD COLUMN     "seoOgImageAlt" TEXT;

-- AlterTable
ALTER TABLE "PageConfig" ADD COLUMN     "seoCanonicalUrl" TEXT,
ADD COLUMN     "seoIsNoIndex" BOOLEAN NOT NULL DEFAULT false,
ADD COLUMN     "seoJsonLdSchema" TEXT,
ADD COLUMN     "seoMetaKeywords" TEXT,
ADD COLUMN     "seoOgImage" TEXT,
ADD COLUMN     "seoOgImageAlt" TEXT,
ADD COLUMN     "seoOgType" TEXT DEFAULT 'website';

-- AlterTable
ALTER TABLE "Service" ADD COLUMN     "seoCanonicalUrl" TEXT,
ADD COLUMN     "seoIsNoIndex" BOOLEAN NOT NULL DEFAULT false,
ADD COLUMN     "seoMetaKeywords" TEXT,
ADD COLUMN     "seoOgImage" TEXT,
ADD COLUMN     "seoOgImageAlt" TEXT;
