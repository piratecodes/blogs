import { Suspense } from "react";
import { connection } from "next/server";
import { getLeadsAdmin } from "@/actions/leads";
import { requireDeskPermission } from "@/actions/auth";
import { PERMISSIONS } from "@/lib/rbac";
import LeadsClient from "@/components/admin/leads/LeadsClient";

export const metadata = { title: "Leads Inbox" };

async function LeadsData() {
  await connection();
  const auth = await requireDeskPermission(PERMISSIONS.LEADS_VIEW_UPDATE);
  const res = await getLeadsAdmin();
  return <LeadsClient initialLeads={res.leads || []} userRole={auth.role} />;
}

export default function LeadsPage() {
  return (
    <Suspense fallback={<div className="p-8 text-xs font-mono text-on-surface-variant">Loading leads...</div>}>
      <LeadsData />
    </Suspense>
  );
}
