export const ADMIN_ROLES = ["SUPER_ADMIN", "MARKETING", "STAFF"];

export const ROLE_META = {
  SUPER_ADMIN: {
    label: "Super Admin",
    badgeClass: "bg-primary/15 text-primary border border-primary/25",
    summary: "Full system, security, branding, services, leads, team, and backup access.",
  },
  MARKETING: {
    label: "Marketing",
    badgeClass: "bg-sky-500/15 text-sky-400 border border-sky-500/25",
    summary: "Blogs, Page Builder, Blog Categories, Media Library, and Technical SEO.",
  },
  STAFF: {
    label: "Staff",
    badgeClass: "bg-amber-500/15 text-amber-400 border border-amber-500/25",
    summary: "Draft-only Blog Posts and Leads status/notes management.",
  },
};

export const PERMISSIONS = {
  DASHBOARD_VIEW: "DASHBOARD_VIEW",
  BLOGS_WRITE_DRAFT: "BLOGS_WRITE_DRAFT",
  BLOGS_PUBLISH_MANAGE: "BLOGS_PUBLISH_MANAGE",
  BLOGS_DELETE_PERMANENT: "BLOGS_DELETE_PERMANENT",
  PAGES_MANAGE: "PAGES_MANAGE",
  CATEGORIES_MANAGE: "CATEGORIES_MANAGE",
  SEO_MANAGE: "SEO_MANAGE",
  MEDIA_LIBRARY_VIEW: "MEDIA_LIBRARY_VIEW",
  MEDIA_UPLOAD_USE: "MEDIA_UPLOAD_USE",
  MEDIA_DELETE: "MEDIA_DELETE",
  LEADS_VIEW_UPDATE: "LEADS_VIEW_UPDATE",
  LEADS_DELETE: "LEADS_DELETE",
  SERVICES_MANAGE: "SERVICES_MANAGE",
  BRAND_MANAGE: "BRAND_MANAGE",
  SETTINGS_MANAGE: "SETTINGS_MANAGE",
  SECURITY_MANAGE: "SECURITY_MANAGE",
  ADMINS_MANAGE: "ADMINS_MANAGE",
  BACKUP_MANAGE: "BACKUP_MANAGE",
  SESSIONS_MANAGE_ALL: "SESSIONS_MANAGE_ALL",
};

const ALL_PERMS = Object.values(PERMISSIONS);

export const ROLE_PERMISSIONS = {
  SUPER_ADMIN: new Set(ALL_PERMS),
  MARKETING: new Set([
    PERMISSIONS.DASHBOARD_VIEW,
    PERMISSIONS.BLOGS_WRITE_DRAFT,
    PERMISSIONS.BLOGS_PUBLISH_MANAGE,
    PERMISSIONS.BLOGS_DELETE_PERMANENT,
    PERMISSIONS.PAGES_MANAGE,
    PERMISSIONS.CATEGORIES_MANAGE,
    PERMISSIONS.SEO_MANAGE,
    PERMISSIONS.MEDIA_LIBRARY_VIEW,
    PERMISSIONS.MEDIA_UPLOAD_USE,
    PERMISSIONS.MEDIA_DELETE,
  ]),
  STAFF: new Set([
    PERMISSIONS.DASHBOARD_VIEW,
    PERMISSIONS.BLOGS_WRITE_DRAFT,
    PERMISSIONS.MEDIA_UPLOAD_USE,
    PERMISSIONS.LEADS_VIEW_UPDATE,
  ]),
};

export const DESK_ROUTE_PERMISSIONS = [
  { prefix: "/desk/pages", permission: PERMISSIONS.PAGES_MANAGE },
  { prefix: "/desk/brand", permission: PERMISSIONS.BRAND_MANAGE },
  { prefix: "/desk/services", permission: PERMISSIONS.SERVICES_MANAGE },
  { prefix: "/desk/blogs", permission: PERMISSIONS.BLOGS_WRITE_DRAFT },
  { prefix: "/desk/categories", permission: PERMISSIONS.CATEGORIES_MANAGE },
  { prefix: "/desk/media", permission: PERMISSIONS.MEDIA_LIBRARY_VIEW },
  { prefix: "/desk/seo", permission: PERMISSIONS.SEO_MANAGE },
  { prefix: "/desk/leads", permission: PERMISSIONS.LEADS_VIEW_UPDATE },
  { prefix: "/desk/security", permission: PERMISSIONS.SECURITY_MANAGE },
  { prefix: "/desk/admins", permission: PERMISSIONS.ADMINS_MANAGE },
  { prefix: "/desk/settings", permission: PERMISSIONS.SETTINGS_MANAGE },
  { prefix: "/desk", permission: PERMISSIONS.DASHBOARD_VIEW },
];

export function normalizeAdminRole(role) {
  if (role === "MARKETING" || role === "STAFF" || role === "SUPER_ADMIN") {
    return role;
  }
  return "STAFF"; // Fail-closed if unknown role
}

export function hasPermission(role, permission) {
  if (!permission) return true;
  const normalized = normalizeAdminRole(role);
  return ROLE_PERMISSIONS[normalized]?.has(permission) ?? false;
}

export function getRequiredPermissionForDeskPath(pathname = "") {
  const cleanPath = String(pathname || "").split("?")[0];
  for (const rule of DESK_ROUTE_PERMISSIONS) {
    if (cleanPath === rule.prefix || cleanPath.startsWith(`${rule.prefix}/`)) {
      return rule.permission;
    }
  }
  return null;
}

export function canAccessDeskPath(role, pathname = "") {
  const required = getRequiredPermissionForDeskPath(pathname);
  if (!required) return false;
  return hasPermission(role, required);
}
