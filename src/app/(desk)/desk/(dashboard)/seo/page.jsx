import { Suspense } from "react";
import { connection } from "next/server";
import { getSeoSettingsAdmin } from "@/actions/seo";
import { getNamecardsAdmin } from "@/actions/namecards";
import { getRedirectsAdmin, getNotFoundLogsAdmin } from "@/actions/redirects";
import { requireDeskPermission } from "@/actions/auth";
import { PERMISSIONS } from "@/lib/rbac";
import SeoStudioClient from "@/components/admin/seo/SeoStudioClient";

export const metadata = { title: "Technical SEO & Namecards" };

async function SeoData() {
  await connection();
  const auth = await requireDeskPermission(PERMISSIONS.SEO_MANAGE);
  const [seo, namecards, redirectsRes, logsRes] = await Promise.all([
    getSeoSettingsAdmin(),
    getNamecardsAdmin(),
    getRedirectsAdmin(),
    getNotFoundLogsAdmin(),
  ]);
  return (
    <SeoStudioClient
      initialSeo={seo}
      initialNamecards={namecards}
      initialRedirects={redirectsRes.redirects || []}
      initialNotFoundLogs={logsRes.logs || []}
      userRole={auth.role}
    />
  );
}

export default function SeoPage() {
  return (
    <Suspense fallback={<div className="p-8 text-xs font-mono text-on-surface-variant">Loading SEO studio...</div>}>
      <SeoData />
    </Suspense>
  );
}
