-- AlterTable
ALTER TABLE "AdminUser" ADD COLUMN     "deskThemeMode" TEXT NOT NULL DEFAULT 'INHERIT';

-- AlterTable
ALTER TABLE "BrandSettings" ADD COLUMN     "deskThemeDefault" TEXT NOT NULL DEFAULT 'BRAND',
ADD COLUMN     "deskThemeLocked" BOOLEAN NOT NULL DEFAULT false;
