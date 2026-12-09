import { Suspense } from "react";
import { connection } from "next/server";
import { getServicesAdmin } from "@/actions/services";
import { requireDeskPermission } from "@/actions/auth";
import { PERMISSIONS } from "@/lib/rbac";
import ServicesAdminClient from "@/components/admin/services/ServicesAdminClient";

export const metadata = { title: "Services Studio" };

async function ServicesData() {
  await connection();
  await requireDeskPermission(PERMISSIONS.SERVICES_MANAGE);
  const services = await getServicesAdmin();
  return <ServicesAdminClient initialServices={services} />;
}

export default function ServicesAdminPage() {
  return (
    <Suspense fallback={<div className="p-8 text-xs font-mono text-on-surface-variant">Loading services...</div>}>
      <ServicesData />
    </Suspense>
  );
}
