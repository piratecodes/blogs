import { Suspense } from "react";
import { connection } from "next/server";
import {
  getSecurityOverview,
  getActiveBans,
  getRecentSecurityLogs,
} from "@/actions/security";
import { requireDeskPermission } from "@/actions/auth";
import { PERMISSIONS } from "@/lib/rbac";
import SecurityHubClient from "@/components/admin/security/SecurityHubClient";

export const metadata = { title: "Security Firewall" };

async function SecurityData() {
  await connection();
  await requireDeskPermission(PERMISSIONS.SECURITY_MANAGE);
  const [overview, bans, logs] = await Promise.all([
    getSecurityOverview(),
    getActiveBans(),
    getRecentSecurityLogs(100),
  ]);

  return (
    <SecurityHubClient
      initialStats={overview.stats}
      initialBans={bans.bans || []}
      initialLogs={logs.logs || []}
    />
  );
}

export default function SecurityPage() {
  return (
    <Suspense fallback={<div className="p-8 text-xs font-mono text-on-surface-variant">Loading firewall telemetry...</div>}>
      <SecurityData />
    </Suspense>
  );
}
