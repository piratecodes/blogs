import { PrismaClient } from "@prisma/client";

const globalForPrisma = globalThis;

const hasRequiredModels =
  !!globalForPrisma.prisma?.blogPost &&
  !!globalForPrisma.prisma?.pageConfig &&
  !!globalForPrisma.prisma?.activityLog &&
  !!globalForPrisma.prisma?.seoSettings &&
  !!globalForPrisma.prisma?.mediaAsset &&
  !!globalForPrisma.prisma?.redirectRule &&
  !!globalForPrisma.prisma?.adminSession &&
  !!globalForPrisma.prisma?.lead &&
  !!globalForPrisma.prisma?.blockedIp &&
  !!globalForPrisma.prisma?.customPage &&
  !!globalForPrisma.prisma?.sectionTemplate &&
  !!globalForPrisma.prisma?.blogRevision &&
  !!globalForPrisma.prisma?.passwordResetToken;

if (globalForPrisma.prisma && !hasRequiredModels) {
  globalForPrisma.prisma.$disconnect?.().catch(() => {});
}

export const prisma =
  globalForPrisma.prisma && hasRequiredModels
    ? globalForPrisma.prisma
    : new PrismaClient();

globalForPrisma.prisma = prisma;

if (!globalForPrisma.__serviceBlogPrismaHooks && typeof process !== "undefined") {
  globalForPrisma.__serviceBlogPrismaHooks = true;
  const shutdown = () => {
    globalForPrisma.prisma?.$disconnect?.().catch(() => {});
  };
  process.once("SIGTERM", shutdown);
  process.once("SIGINT", shutdown);
}
