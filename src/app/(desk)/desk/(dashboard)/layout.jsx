import { Suspense } from "react";
import { connection } from "next/server";
import { redirect } from "next/navigation";
import { getAuthUser } from "@/actions/auth";
import { getCachedBrandSettings } from "@/lib/data/public";
import { SidebarProvider } from "@/components/admin/layout/SidebarContext";
import DeskSidebar from "@/components/admin/layout/DeskSidebar";
import DeskTopNav from "@/components/admin/layout/DeskTopNav";

async function AuthenticatedShell({ children }) {
  await connection();
  const [user, brand] = await Promise.all([
    getAuthUser(),
    getCachedBrandSettings(),
  ]);

  if (!user) {
    redirect("/desk/login?clear=1");
  }

  return (
    <SidebarProvider brand={brand} user={user}>
      <div className="min-h-screen flex bg-background text-on-background">
        <DeskSidebar user={user} brand={brand} />
        <div className="flex-1 flex flex-col min-w-0">
          <DeskTopNav user={user} />
          <main className="flex-1 p-4 lg:p-8 max-w-7xl w-full mx-auto">
            {children}
          </main>
        </div>
      </div>
    </SidebarProvider>
  );
}

export default function DashboardLayout({ children }) {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen flex items-center justify-center bg-background text-on-surface-variant font-mono text-xs uppercase tracking-widest">
          Initializing Owner Desk...
        </div>
      }
    >
      <AuthenticatedShell>{children}</AuthenticatedShell>
    </Suspense>
  );
}
