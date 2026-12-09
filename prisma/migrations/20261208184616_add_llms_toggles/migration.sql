-- AlterTable
ALTER TABLE "SeoSettings" ADD COLUMN     "llmsFullTxtEnabled" BOOLEAN NOT NULL DEFAULT true,
ADD COLUMN     "llmsTxtEnabled" BOOLEAN NOT NULL DEFAULT true;
