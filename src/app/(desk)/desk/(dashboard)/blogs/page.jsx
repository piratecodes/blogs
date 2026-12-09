import { Suspense } from "react";
import { connection } from "next/server";
import { prisma } from "@/lib/prisma";
import { getBlogsAdmin } from "@/actions/blogs";
import { requireDeskPermission } from "@/actions/auth";
import { PERMISSIONS } from "@/lib/rbac";
import BlogsAdminClient from "@/components/admin/blogs/BlogsAdminClient";

export const metadata = { title: "Blog Posts" };

async function BlogsData() {
  await connection();
  const auth = await requireDeskPermission(PERMISSIONS.BLOGS_WRITE_DRAFT);
  const [{ blogs }, categories, namecards] = await Promise.all([
    getBlogsAdmin(),
    prisma.category.findMany({
      where: { deletedAt: null },
      orderBy: [{ sortOrder: "asc" }, { name: "asc" }],
      select: { id: true, name: true, slug: true, deletedAt: true },
    }),
    prisma.namecard.findMany({
      where: { isActive: true },
      orderBy: { name: "asc" },
    }),
  ]);
  return (
    <BlogsAdminClient
      initialBlogs={blogs}
      categories={categories}
      namecards={namecards}
      userRole={auth.role}
    />
  );
}

export default function BlogsAdminPage() {
  return (
    <Suspense fallback={<div className="p-8 text-xs font-mono text-on-surface-variant">Loading blog studio...</div>}>
      <BlogsData />
    </Suspense>
  );
}
