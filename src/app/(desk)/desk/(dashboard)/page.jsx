import { Suspense } from "react";
import { connection } from "next/server";
import { redirect } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { getAuthUser } from "@/actions/auth";
import { hasPermission, PERMISSIONS } from "@/lib/rbac";
import DashboardClient from "@/components/admin/dashboard/DashboardClient";
import { subDays, format } from "date-fns";

export const metadata = {
  title: "Dashboard",
};

async function DashboardData() {
  await connection();
  const user = await getAuthUser();
  if (!user) {
    redirect("/desk/login?clear=1");
  }

  const role = user.role || "STAFF";
  const canLeads = hasPermission(role, PERMISSIONS.LEADS_VIEW_UPDATE);
  const canSecurity = hasPermission(role, PERMISSIONS.SECURITY_MANAGE);
  const canAdmins = hasPermission(role, PERMISSIONS.ADMINS_MANAGE);
  const canServices = hasPermission(role, PERMISSIONS.SERVICES_MANAGE);
  const canCategories = hasPermission(role, PERMISSIONS.CATEGORIES_MANAGE);

  const now = new Date();
  const [
    blogCount,
    categoryCount,
    serviceCount,
    leadCount,
    newLeadCount,
    activeBansCount,
    totalViewsAgg,
    topPosts,
    recentActivities,
    recentLeads,
    recentPosts,
    allRecentLeads,
  ] = await Promise.all([
    prisma.blogPost.count({ where: { deletedAt: null } }),
    canCategories ? prisma.category.count({ where: { deletedAt: null } }) : Promise.resolve(0),
    canServices ? prisma.service.count({ where: { deletedAt: null } }) : Promise.resolve(0),
    canLeads ? prisma.lead.count() : Promise.resolve(0),
    canLeads ? prisma.lead.count({ where: { status: "NEW" } }) : Promise.resolve(0),
    canSecurity
      ? prisma.blockedIp.count({ where: { blockedUntil: { gt: now } } })
      : Promise.resolve(0),
    prisma.blogPost.aggregate({
      _sum: { viewsCount: true },
      where: { deletedAt: null },
    }),
    prisma.blogPost.findMany({
      where: { deletedAt: null, isPublished: true },
      orderBy: { viewsCount: "desc" },
      take: 5,
      select: {
        id: true,
        title: true,
        slug: true,
        viewsCount: true,
        category: { select: { slug: true, name: true } },
      },
    }),
    canAdmins
      ? prisma.activityLog.findMany({ orderBy: { createdAt: "desc" }, take: 50 })
      : Promise.resolve([]),
    canLeads
      ? prisma.lead.findMany({ orderBy: { createdAt: "desc" }, take: 5 })
      : Promise.resolve([]),
    prisma.blogPost.findMany({
      where: { createdAt: { gte: subDays(now, 7) } },
      select: { createdAt: true },
    }),
    canLeads
      ? prisma.lead.findMany({
          where: { createdAt: { gte: subDays(now, 7) } },
          select: { createdAt: true },
        })
      : Promise.resolve([]),
  ]);

  const chartData = Array.from({ length: 7 }).map((_, idx) => {
    const d = subDays(now, 6 - idx);
    const key = format(d, "yyyy-MM-dd");
    const dayLabel = format(d, "MMM d");
    return {
      day: dayLabel,
      posts: recentPosts.filter(
        (p) => format(new Date(p.createdAt), "yyyy-MM-dd") === key
      ).length,
      leads: allRecentLeads.filter(
        (l) => format(new Date(l.createdAt), "yyyy-MM-dd") === key
      ).length,
    };
  });

  return (
    <DashboardClient
      userRole={role}
      stats={{
        blogCount,
        categoryCount,
        serviceCount,
        leadCount,
        newLeadCount,
        activeBansCount,
        totalBlogViews: totalViewsAgg?._sum?.viewsCount || 0,
      }}
      chartData={chartData}
      topPosts={topPosts}
      recentActivities={recentActivities}
      recentLeads={recentLeads}
    />
  );
}

export default function DashboardPage() {
  return (
    <Suspense fallback={<div className="p-8 text-xs font-mono text-on-surface-variant">Loading dashboard...</div>}>
      <DashboardData />
    </Suspense>
  );
}
