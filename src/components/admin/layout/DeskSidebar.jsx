"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { motion, AnimatePresence } from "framer-motion";
import {
  LayoutDashboard,
  Layers,
  Palette,
  Briefcase,
  FolderTree,
  FileText,
  Globe,
  Inbox,
  ShieldCheck,
  Users,
  Settings,
  ChevronRight,
  Pencil,
  Image as ImageIcon,
} from "lucide-react";
import { useSidebar } from "./SidebarContext";
import { canAccessDeskPath, ROLE_META, normalizeAdminRole } from "@/lib/rbac";

const navItems = [
  { name: "Dashboard", path: "/desk", icon: LayoutDashboard },
  { name: "Pages Studio", path: "/desk/pages", icon: Layers },
  { name: "Brand & Colors", path: "/desk/brand", icon: Palette },
  { name: "Services", path: "/desk/services", icon: Briefcase },
  { name: "Blog Posts", path: "/desk/blogs", icon: FileText },
  { name: "Blog Categories", path: "/desk/categories", icon: FolderTree },
  { name: "Media Library", path: "/desk/media", icon: ImageIcon },
  { name: "Technical SEO", path: "/desk/seo", icon: Globe },
  { name: "Leads Inbox", path: "/desk/leads", icon: Inbox },
  { name: "Security Firewall", path: "/desk/security", icon: ShieldCheck },
  { name: "Admins & Activity", path: "/desk/admins", icon: Users },
];

export default function DeskSidebar({ user, brand }) {
  const pathname = usePathname();
  const { isOpen, setIsOpen, setProfileModalOpen } = useSidebar();
  const role = normalizeAdminRole(user?.role);
  const visibleNavItems = navItems.filter((item) =>
    canAccessDeskPath(role, item.path)
  );
  const canSettings = canAccessDeskPath(role, "/desk/settings");
  const roleInfo = ROLE_META[role] || ROLE_META.STAFF;

  return (
    <>
      <AnimatePresence>
        {isOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setIsOpen(false)}
            className="fixed inset-0 bg-black/60 backdrop-blur-sm z-40 lg:hidden"
          />
        )}
      </AnimatePresence>

      <aside
        className={`fixed lg:sticky top-0 lg:top-4 left-0 w-72 max-w-[85vw] bg-surface-container-lowest/85 backdrop-blur-3xl border border-outline/15 flex flex-col shrink-0 h-screen lg:h-[calc(100vh-32px)] lg:m-4 lg:mr-0 rounded-r-[2rem] lg:rounded-[2rem] overflow-hidden z-50 shadow-2xl transition-transform duration-300 ${
          isOpen ? "translate-x-0" : "-translate-x-full lg:translate-x-0"
        }`}
      >
        <div className="absolute -top-24 -left-24 w-56 h-56 bg-primary/15 rounded-full blur-[90px] pointer-events-none" />

        {/* Brand Header */}
        <div className="h-22 flex items-center px-6 border-b border-outline/10 shrink-0 relative z-10">
          <Link href="/desk" className="flex items-center gap-3 group">
            {brand?.logoUrl ? (
              <img
                src={brand.logoUrl}
                alt={brand.brandName || "Brand"}
                className="h-9 w-auto object-contain rounded-lg"
              />
            ) : (
              <div className="w-9 h-9 rounded-xl bg-primary text-on-primary flex items-center justify-center font-display font-black text-sm">
                {(brand?.brandName || "SB").slice(0, 2).toUpperCase()}
              </div>
            )}
            <div className="flex flex-col min-w-0">
              <span className="font-display font-bold text-xs tracking-wider uppercase text-on-surface truncate">
                {brand?.brandName || "Studio"}
              </span>
              <span className="text-[9px] tracking-[0.2em] uppercase font-semibold text-primary">
                Owner Desk
              </span>
            </div>
          </Link>
        </div>

        {/* Navigation */}
        <nav className="flex-1 py-4 px-3 space-y-1.5 overflow-y-auto scrollbar-none relative z-10">
          {visibleNavItems.map((item) => {
            const isActive =
              item.path === "/desk"
                ? pathname === "/desk"
                : pathname.startsWith(item.path);
            const Icon = item.icon;
            return (
              <Link
                key={item.path}
                href={item.path}
                onClick={() => setIsOpen(false)}
                className={`group flex items-center px-3.5 py-2.5 text-xs font-display font-semibold tracking-wider uppercase rounded-xl transition-all duration-200 ${
                  isActive
                    ? "bg-primary/15 text-primary border border-primary/25 shadow-sm"
                    : "text-on-surface-variant hover:text-on-surface hover:bg-surface-container/70 border border-transparent"
                }`}
              >
                <div
                  className={`mr-3 w-7 h-7 rounded-lg flex items-center justify-center transition-colors ${
                    isActive
                      ? "bg-primary text-on-primary"
                      : "bg-surface-container-high text-on-surface-variant group-hover:text-primary"
                  }`}
                >
                  <Icon className="w-4 h-4" />
                </div>
                <span className="truncate">{item.name}</span>
                {!isActive && (
                  <ChevronRight className="ml-auto w-3.5 h-3.5 opacity-0 -translate-x-1 group-hover:opacity-100 group-hover:translate-x-0 transition-all text-primary" />
                )}
              </Link>
            );
          })}
        </nav>

        {/* User + Company Settings Footer */}
        <div className="p-4 border-t border-outline/10 bg-surface-container-low/50 shrink-0 relative z-10 space-y-3">
          <button
            type="button"
            onClick={() => {
              setProfileModalOpen(true);
              setIsOpen(false);
            }}
            className="w-full flex items-center gap-3 p-2 -m-1 rounded-2xl hover:bg-surface-container/80 transition-colors text-left group cursor-pointer"
            title="Edit Profile"
          >
            <div className="w-10 h-10 rounded-full bg-surface-container-highest border border-outline/20 group-hover:border-primary/40 flex items-center justify-center font-display font-bold text-primary shrink-0 overflow-hidden transition-colors">
              {user?.profileImage ? (
                <img
                  src={user.profileImage}
                  alt={user.firstName}
                  className="w-full h-full object-cover"
                />
              ) : (
                (user?.firstName?.[0] || "A").toUpperCase()
              )}
            </div>
            <div className="min-w-0 flex-1">
              <div className="flex items-center gap-1.5">
                <p className="text-xs font-bold text-on-surface group-hover:text-primary transition-colors truncate">
                  {user?.firstName} {user?.lastName}
                </p>
                <span
                  className={`px-1.5 py-0.5 rounded text-[8px] font-mono font-bold uppercase shrink-0 ${roleInfo.badgeClass}`}
                >
                  {roleInfo.label}
                </span>
              </div>
              <p className="text-[10px] text-primary uppercase tracking-widest truncate">
                {user?.designation || roleInfo.label}
              </p>
            </div>
            <Pencil className="w-3.5 h-3.5 text-on-surface-variant group-hover:text-primary shrink-0 opacity-60 group-hover:opacity-100 transition-opacity" />
          </button>

          {canSettings && (
            <Link
              href="/desk/settings"
              onClick={() => setIsOpen(false)}
              className={`w-full flex items-center justify-center gap-2 px-3 py-2.5 rounded-xl text-[11px] font-display font-bold uppercase tracking-wider border transition-all ${
                pathname.startsWith("/desk/settings")
                  ? "bg-primary text-on-primary border-primary"
                  : "bg-surface-container border-outline/15 text-on-surface hover:border-primary/40 hover:text-primary"
              }`}
            >
              <Settings className="w-3.5 h-3.5" />
              Company Settings
            </Link>
          )}
        </div>
      </aside>
    </>
  );
}
