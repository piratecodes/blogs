import { Suspense } from "react";
import { connection } from "next/server";
import { getAllPageConfigsAdmin } from "@/actions/pages";
import {
  getCustomPagesAdmin,
  getSectionTemplatesAdmin,
} from "@/actions/custom-pages";
import { requireDeskPermission } from "@/actions/auth";
import { PERMISSIONS } from "@/lib/rbac";
import PagesStudioClient from "@/components/admin/pages/PagesStudioClient";

export const metadata = { title: "Pages Studio" };

async function PagesData() {
  await connection();
  await requireDeskPermission(PERMISSIONS.PAGES_MANAGE);
  const [configs, customPages, sectionTemplates] = await Promise.all([
    getAllPageConfigsAdmin(),
    getCustomPagesAdmin(),
    getSectionTemplatesAdmin(),
  ]);
  return (
    <PagesStudioClient
      initialConfigs={configs}
      initialCustomPages={customPages}
      initialSectionTemplates={sectionTemplates}
    />
  );
}

export default function PagesStudioPage() {
  return (
    <Suspense fallback={<div className="p-8 text-xs font-mono text-on-surface-variant">Loading pages studio...</div>}>
      <PagesData />
    </Suspense>
  );
}
