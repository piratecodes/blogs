import { Suspense } from "react";
import { connection } from "next/server";
import { getCategoriesAdmin } from "@/actions/categories";
import { requireDeskPermission } from "@/actions/auth";
import { PERMISSIONS } from "@/lib/rbac";
import CategoriesAdminClient from "@/components/admin/categories/CategoriesAdminClient";

export const metadata = { title: "Blog Categories" };

async function CategoriesData() {
  await connection();
  await requireDeskPermission(PERMISSIONS.CATEGORIES_MANAGE);
  const categories = await getCategoriesAdmin();
  return <CategoriesAdminClient initialCategories={categories} />;
}

export default function CategoriesPage() {
  return (
    <Suspense fallback={<div className="p-8 text-xs font-mono text-on-surface-variant">Loading categories...</div>}>
      <CategoriesData />
    </Suspense>
  );
}
