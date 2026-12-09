"use client";

import Link from "next/link";
import { motion } from "framer-motion";
import {
  FileText,
  FolderTree,
  Briefcase,
  Inbox,
  ShieldAlert,
  Activity,
  Plus,
  Layers,
  Palette,
  Globe,
  Eye,
  ExternalLink,
} from "lucide-react";
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
} from "recharts";
import DeskPageHero from "@/components/admin/layout/DeskPageHero";
import { hasPermission, PERMISSIONS } from "@/lib/rbac";
import { format } from "date-fns";

export default function DashboardClient({
  userRole = "SUPER_ADMIN",
  stats,
  chartData,
  topPosts = [],
  recentActivities,
  recentLeads,
}) {
  const canPages = hasPermission(userRole, PERMISSIONS.PAGES_MANAGE);
  const canServices = hasPermission(userRole, PERMISSIONS.SERVICES_MANAGE);
  const canCategories = hasPermission(userRole, PERMISSIONS.CATEGORIES_MANAGE);
  const canLeads = hasPermission(userRole, PERMISSIONS.LEADS_VIEW_UPDATE);
  const canSecurity = hasPermission(userRole, PERMISSIONS.SECURITY_MANAGE);
  const canAdmins = hasPermission(userRole, PERMISSIONS.ADMINS_MANAGE);
  const canBrand = hasPermission(userRole, PERMISSIONS.BRAND_MANAGE);
  const canSeo = hasPermission(userRole, PERMISSIONS.SEO_MANAGE);

  const kpis = [
    {
      label: "Blog Posts",
      value: stats.blogCount,
      sub: `${(stats.totalBlogViews || 0).toLocaleString()} Total Reads`,
      icon: FileText,
      href: "/desk/blogs",
      visible: true,
    },
    {
      label: "Active Services",
      value: stats.serviceCount,
      sub: "CMS Managed",
      icon: Briefcase,
      href: "/desk/services",
      visible: canServices,
    },
    {
      label: "Contact Leads",
      value: stats.leadCount,
      sub: `${stats.newLeadCount} New`,
      icon: Inbox,
      href: "/desk/leads",
      visible: canLeads,
    },
    {
      label: "Quarantined IPs",
      value: stats.activeBansCount,
      sub: stats.activeBansCount > 0 ? "Threat Contained" : "Nominal",
      icon: ShieldAlert,
      href: "/desk/security",
      visible: canSecurity,
    },
  ].filter((k) => k.visible);

  return (
    <div className="space-y-8 pb-12">
      <DeskPageHero
        title="Command Center"
        description="Unified publishing telemetry, modular page control, and workspace shortcuts."
        iconNode={<Activity className="w-6 h-6 text-primary" />}
        actions={
          <div className="flex flex-wrap gap-2">
            <Link
              href="/desk/blogs"
              className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-primary text-on-primary text-xs font-display font-bold uppercase tracking-wider hover:bg-primary-container transition-colors"
            >
              <Plus className="w-4 h-4" />
              New Blog Post
            </Link>
            {canPages && (
              <Link
                href="/desk/pages"
                className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-surface-container border border-outline/20 text-xs font-display font-bold uppercase tracking-wider text-on-surface hover:border-primary/40"
              >
                <Layers className="w-4 h-4 text-primary" />
                Pages Studio
              </Link>
            )}
          </div>
        }
      />

      {/* KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {kpis.map((kpi, i) => {
          const Icon = kpi.icon;
          return (
            <motion.div
              key={kpi.label}
              initial={{ opacity: 0, y: 14 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: i * 0.05 }}
            >
              <Link
                href={kpi.href}
                className="block p-6 rounded-3xl bg-surface-container-lowest/75 border border-outline/15 hover:border-primary/40 transition-all shadow-md group"
              >
                <div className="flex items-center justify-between mb-3">
                  <span className="text-[11px] font-display font-bold uppercase tracking-widest text-on-surface-variant">
                    {kpi.label}
                  </span>
                  <div className="w-9 h-9 rounded-xl bg-primary/15 text-primary flex items-center justify-center group-hover:bg-primary group-hover:text-on-primary transition-colors">
                    <Icon className="w-4 h-4" />
                  </div>
                </div>
                <div className="font-display text-3xl font-extrabold text-on-surface">
                  {kpi.value}
                </div>
                <p className="text-xs text-primary font-medium mt-1">{kpi.sub}</p>
              </Link>
            </motion.div>
          );
        })}
      </div>

      {/* Publishing & Lead Activity Chart */}
      <div className="rounded-3xl bg-surface-container-lowest/75 border border-outline/15 p-6 shadow-md">
        <div className="flex items-center justify-between mb-6">
          <div>
            <h2 className="font-display text-sm font-bold uppercase tracking-widest text-on-surface">
              7-Day Content & Lead Velocity
            </h2>
            <p className="text-xs text-on-surface-variant mt-0.5">
              Posts published vs incoming inquiries
            </p>
          </div>
        </div>
        <div className="h-64 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart data={chartData}>
              <defs>
                <linearGradient id="colorPosts" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#d96b43" stopOpacity={0.35} />
                  <stop offset="95%" stopColor="#d96b43" stopOpacity={0} />
                </linearGradient>
                <linearGradient id="colorLeads" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#8ea0ad" stopOpacity={0.35} />
                  <stop offset="95%" stopColor="#8ea0ad" stopOpacity={0} />
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.06)" />
              <XAxis dataKey="day" stroke="#8ea0ad" fontSize={11} />
              <YAxis stroke="#8ea0ad" fontSize={11} allowDecimals={false} />
              <Tooltip
                contentStyle={{
                  backgroundColor: "#171a24",
                  border: "1px solid rgba(255,255,255,0.12)",
                  borderRadius: "12px",
                  fontSize: "12px",
                }}
              />
              <Area
                type="monotone"
                dataKey="posts"
                name="Blogs"
                stroke="#d96b43"
                fillOpacity={1}
                fill="url(#colorPosts)"
              />
              <Area
                type="monotone"
                dataKey="leads"
                name="Leads"
                stroke="#8ea0ad"
                fillOpacity={1}
                fill="url(#colorLeads)"
              />
            </AreaChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* Activity Tracker & Quick Links */}
      <div className={`grid grid-cols-1 ${canAdmins ? "lg:grid-cols-2" : ""} gap-6`}>
        {canAdmins && (
          <div className="rounded-3xl bg-surface-container-lowest/75 border border-outline/15 p-6 shadow-md">
            <div className="flex items-center justify-between mb-4">
              <h3 className="font-display text-sm font-bold uppercase tracking-widest text-on-surface">
                Recent Admin Activity
              </h3>
              <Link
                href="/desk/admins"
                className="text-xs font-semibold text-primary hover:underline"
              >
                View Full Log
              </Link>
            </div>
            <div className="space-y-3 max-h-[420px] overflow-y-auto pr-1.5 scrollbar-thin scrollbar-thumb-outline/30 scrollbar-track-transparent">
              {recentActivities.length > 0 ? (
                recentActivities.map((act) => (
                  <div
                    key={act.id}
                    className="p-3.5 rounded-2xl bg-surface-container/60 border border-outline/10 flex items-start justify-between gap-3"
                  >
                    <div className="min-w-0">
                      <div className="flex items-center gap-2">
                        <span className="text-[10px] font-mono font-bold px-2 py-0.5 rounded bg-primary/15 text-primary uppercase">
                          {act.action}
                        </span>
                        <span className="text-xs font-semibold text-on-surface truncate">
                          {act.adminName || "Admin"}
                        </span>
                      </div>
                      <p className="text-xs text-on-surface-variant mt-1">
                        {act.summary}
                      </p>
                    </div>
                    <span className="text-[11px] font-mono text-on-surface-variant shrink-0">
                      {format(new Date(act.createdAt), "MMM d, HH:mm")}
                    </span>
                  </div>
                ))
              ) : (
                <p className="text-sm text-on-surface-variant py-8 text-center">
                  No admin activity logged yet.
                </p>
              )}
            </div>
          </div>
        )}

        <div className="rounded-3xl bg-surface-container-lowest/75 border border-outline/15 p-6 shadow-md space-y-4">
          <h3 className="font-display text-sm font-bold uppercase tracking-widest text-on-surface">
            Workspace Shortcuts
          </h3>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {canBrand && (
              <Link
                href="/desk/brand"
                className="p-4 rounded-2xl bg-surface-container/70 border border-outline/15 hover:border-primary/40 flex items-center gap-3 text-xs font-bold text-on-surface"
              >
                <Palette className="w-4 h-4 text-primary" />
                Brand &amp; Typography
              </Link>
            )}
            {canCategories && (
              <Link
                href="/desk/categories"
                className="p-4 rounded-2xl bg-surface-container/70 border border-outline/15 hover:border-primary/40 flex items-center gap-3 text-xs font-bold text-on-surface"
              >
                <FolderTree className="w-4 h-4 text-primary" />
                Blog Categories
              </Link>
            )}
            {canSeo && (
              <Link
                href="/desk/seo"
                className="p-4 rounded-2xl bg-surface-container/70 border border-outline/15 hover:border-primary/40 flex items-center gap-3 text-xs font-bold text-on-surface"
              >
                <Globe className="w-4 h-4 text-primary" />
                Technical SEO &amp; Redirects
              </Link>
            )}
            {canServices && (
              <Link
                href="/desk/services"
                className="p-4 rounded-2xl bg-surface-container/70 border border-outline/15 hover:border-primary/40 flex items-center gap-3 text-xs font-bold text-on-surface"
              >
                <Briefcase className="w-4 h-4 text-primary" />
                Services
              </Link>
            )}
            {canLeads && (
              <Link
                href="/desk/leads"
                className="p-4 rounded-2xl bg-surface-container/70 border border-outline/15 hover:border-primary/40 flex items-center gap-3 text-xs font-bold text-on-surface"
              >
                <Inbox className="w-4 h-4 text-primary" />
                Leads Inbox
              </Link>
            )}
            <Link
              href="/desk/blogs"
              className="p-4 rounded-2xl bg-surface-container/70 border border-outline/15 hover:border-primary/40 flex items-center gap-3 text-xs font-bold text-on-surface"
            >
              <FileText className="w-4 h-4 text-primary" />
              Blog Studio
            </Link>
          </div>

          {canLeads && (
            <div className="pt-2 space-y-2">
              {recentLeads.slice(0, 3).map((lead) => (
                <Link
                  key={lead.id}
                  href="/desk/leads"
                  className="flex items-center justify-between p-3 rounded-xl bg-surface-container/40 border border-outline/10 hover:border-primary/30 text-xs"
                >
                  <div className="min-w-0">
                    <p className="font-bold text-on-surface truncate">
                      {lead.firstName} {lead.lastName}
                    </p>
                    <p className="text-on-surface-variant truncate">{lead.email}</p>
                  </div>
                  <span className="px-2 py-0.5 rounded bg-primary/15 text-primary font-mono text-[10px] font-bold">
                    {lead.status}
                  </span>
                </Link>
              ))}
            </div>
          )}

          {topPosts.length > 0 && (
            <div className="pt-3 border-t border-outline/10 space-y-2">
              <div className="flex items-center justify-between">
                <h4 className="font-display text-xs font-bold uppercase tracking-widest text-on-surface-variant flex items-center gap-1.5">
                  <Eye className="w-3.5 h-3.5 text-primary" />
                  Most Read Articles
                </h4>
                <Link href="/desk/blogs" className="text-[11px] font-semibold text-primary hover:underline">
                  Manage Posts
                </Link>
              </div>
              {topPosts.map((post) => (
                <a
                  key={post.id}
                  href={`/blog/${post.category?.slug || "general"}/${post.slug}`}
                  target="_blank"
                  rel="noreferrer"
                  className="flex items-center justify-between gap-2 p-2.5 rounded-xl bg-surface-container/40 border border-outline/10 hover:border-primary/30 text-xs group"
                >
                  <span className="font-semibold text-on-surface group-hover:text-primary truncate">
                    {post.title}
                  </span>
                  <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-primary/10 text-primary font-mono text-[10px] font-bold shrink-0">
                    {(post.viewsCount || 0).toLocaleString()} reads
                    <ExternalLink className="w-3 h-3" />
                  </span>
                </a>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
