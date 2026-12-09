import { Suspense } from "react";
import { connection } from "next/server";
import { getBrandSettingsAdmin } from "@/actions/brand";
import { requireDeskPermission } from "@/actions/auth";
import { PERMISSIONS } from "@/lib/rbac";
import BrandStudioClient from "@/components/admin/brand/BrandStudioClient";

export const metadata = { title: "Brand & Colors" };

async function BrandData() {
  await connection();
  await requireDeskPermission(PERMISSIONS.BRAND_MANAGE);
  const brand = await getBrandSettingsAdmin();
  return <BrandStudioClient initialBrand={brand} />;
}

export default function BrandPage() {
  return (
    <Suspense fallback={<div className="p-8 text-xs font-mono text-on-surface-variant">Loading brand studio...</div>}>
      <BrandData />
    </Suspense>
  );
}
