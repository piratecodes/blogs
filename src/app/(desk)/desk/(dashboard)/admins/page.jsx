import { Suspense } from "react";
import { connection } from "next/server";
import { getAdminsAndActivity } from "@/actions/admins";
import { requireDeskPermission } from "@/actions/auth";
import { PERMISSIONS } from "@/lib/rbac";
import AdminsActivityClient from "@/components/admin/admins/AdminsActivityClient";

export const metadata = { title: "Admins & Activity" };

async function AdminsData() {
  await connection();
  const auth = await requireDeskPermission(PERMISSIONS.ADMINS_MANAGE);
  const data = await getAdminsAndActivity();

  return (
    <AdminsActivityClient
      initialAdmins={data.admins || []}
      initialActivities={data.activities || []}
      currentUserId={auth.userId}
      currentSessionId={data.currentSessionId || null}
    />
  );
}

export default function AdminsPage() {
  return (
    <Suspense fallback={<div className="p-8 text-xs font-mono text-on-surface-variant">Loading admin directory...</div>}>
      <AdminsData />
    </Suspense>
  );
}
