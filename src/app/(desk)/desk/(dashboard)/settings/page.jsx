import { Suspense } from "react";
import { connection } from "next/server";
import { getCompanySettingsAdmin } from "@/actions/settings";
import { requireDeskPermission } from "@/actions/auth";
import { PERMISSIONS } from "@/lib/rbac";
import CompanySettingsClient from "@/components/admin/settings/CompanySettingsClient";

export const metadata = { title: "Company Settings" };

async function SettingsData() {
  await connection();
  await requireDeskPermission(PERMISSIONS.SETTINGS_MANAGE);
  const settings = await getCompanySettingsAdmin();
  return <CompanySettingsClient initialSettings={settings} />;
}

export default function SettingsPage() {
  return (
    <Suspense fallback={<div className="p-8 text-xs font-mono text-on-surface-variant">Loading settings...</div>}>
      <SettingsData />
    </Suspense>
  );
}
