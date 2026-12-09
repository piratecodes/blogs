"use client";

import { useState, useMemo, useEffect } from "react";
import { useRouter } from "next/navigation";
import {
  Users,
  Plus,
  Activity,
  ShieldOff,
  ShieldCheck,
  Search,
  Filter,
  Calendar,
  Pencil,
  X,
  Loader2,
  MonitorSmartphone,
} from "lucide-react";
import DeskPageHero from "@/components/admin/layout/DeskPageHero";
import DeskPaginationBar from "@/components/admin/shared/DeskPaginationBar";
import CroppedImageUploader from "@/components/admin/shared/CroppedImageUploader";
import ProfileEditModal from "@/components/admin/shared/ProfileEditModal";
import SessionsManagerModal from "@/components/admin/shared/SessionsManagerModal";
import StyledSelect from "@/components/shared/StyledSelect";
import {
  createAdminUser,
  toggleAdminActive,
  updateAdminRole,
} from "@/actions/admins";
import { ADMIN_ROLES, ROLE_META, normalizeAdminRole } from "@/lib/rbac";
import {
  commitAndFlushPendingUploads,
  flushPendingUploads,
} from "@/lib/client-media";
import { format } from "date-fns";
import toast from "react-hot-toast";

export default function AdminsActivityClient({
  initialAdmins,
  initialActivities,
  currentUserId,
  currentSessionId = null,
}) {
  const router = useRouter();
  const [admins, setAdmins] = useState(initialAdmins || []);
  const [activities, setActivities] = useState(initialActivities || []);
  const [showAdd, setShowAdd] = useState(false);
  const [savingAdmin, setSavingAdmin] = useState(false);
  const [newProfileImage, setNewProfileImage] = useState("");
  const [newAdminRole, setNewAdminRole] = useState("MARKETING");
  const [sessionModalAdminId, setSessionModalAdminId] = useState(null);

  useEffect(() => {
    setAdmins(initialAdmins || []);
  }, [initialAdmins]);

  useEffect(() => {
    setActivities(initialActivities || []);
  }, [initialActivities]);
  const [editingAdmin, setEditingAdmin] = useState(null);
  const [filterAdmin, setFilterAdmin] = useState("");
  const [filterEntity, setFilterEntity] = useState("ALL");
  const [sortOrder, setSortOrder] = useState("NEWEST");
  const [searchActivity, setSearchActivity] = useState("");
  const [currentPage, setCurrentPage] = useState(1);
  const [itemsPerPage, setItemsPerPage] = useState(10);

  const uniqueEntities = useMemo(() => {
    return [...new Set(activities.map((a) => a.entityType).filter(Boolean))].sort();
  }, [activities]);

  const filteredActivities = useMemo(() => {
    let result = [...activities];

    if (filterAdmin) {
      result = result.filter((act) => act.adminId === filterAdmin);
    }

    if (filterEntity !== "ALL") {
      result = result.filter((act) => act.entityType === filterEntity);
    }

    if (searchActivity.trim()) {
      const q = searchActivity.toLowerCase();
      result = result.filter(
        (act) =>
          act.summary?.toLowerCase().includes(q) ||
          act.action?.toLowerCase().includes(q) ||
          act.entityType?.toLowerCase().includes(q) ||
          act.adminName?.toLowerCase().includes(q) ||
          act.ipAddress?.toLowerCase().includes(q)
      );
    }

    result.sort((a, b) =>
      sortOrder === "OLDEST"
        ? new Date(a.createdAt) - new Date(b.createdAt)
        : new Date(b.createdAt) - new Date(a.createdAt)
    );

    return result;
  }, [activities, filterAdmin, filterEntity, searchActivity, sortOrder]);

  useEffect(() => {
    setCurrentPage(1);
  }, [filterAdmin, filterEntity, searchActivity, sortOrder, itemsPerPage]);

  const totalPages = Math.max(1, Math.ceil(filteredActivities.length / itemsPerPage));
  const paginatedActivities = filteredActivities.slice(
    (currentPage - 1) * itemsPerPage,
    currentPage * itemsPerPage
  );

  const handleCreate = async (e) => {
    e.preventDefault();
    if (savingAdmin) return;
    setSavingAdmin(true);
    try {
      const fd = new FormData(e.currentTarget);
      fd.set("profileImage", newProfileImage || "");
      const res = await createAdminUser(fd);
      if (res.success) {
        commitAndFlushPendingUploads(newProfileImage);
        toast.success("Admin created!");
        if (res.admin) {
          setAdmins((prev) => [...prev, res.admin]);
        }
        setNewProfileImage("");
        setNewAdminRole("MARKETING");
        setShowAdd(false);
        router.refresh();
      } else {
        toast.error(res.error || "Failed to create admin");
      }
    } catch {
      toast.error("Failed to create admin");
    } finally {
      setSavingAdmin(false);
    }
  };

  const handleToggle = async (adm) => {
    const res = await toggleAdminActive(adm.id, !adm.isActive);
    if (res.success) {
      setAdmins((prev) =>
        prev.map((a) => (a.id === adm.id ? { ...a, isActive: !adm.isActive } : a))
      );
      toast.success(adm.isActive ? "Admin deactivated" : "Admin activated");
    } else {
      toast.error(res.error);
    }
  };

  const handleRoleChange = async (adm, nextRole) => {
    const res = await updateAdminRole(adm.id, nextRole);
    if (res.success) {
      setAdmins((prev) =>
        prev.map((a) => (a.id === adm.id ? { ...a, role: nextRole } : a))
      );
      toast.success(`Role updated to ${ROLE_META[nextRole]?.label || nextRole}`);
      router.refresh();
    } else {
      toast.error(res.error || "Failed to update role");
    }
  };

  return (
    <div className="space-y-8 pb-12">
      <DeskPageHero
        title="Admins & Activity Tracker"
        description="Manage equal-access administrators, monitor active sessions, and audit every CMS mutation in real time."
        iconNode={<Users className="w-6 h-6 text-primary" />}
        actions={
          <button
            type="button"
            onClick={() => setShowAdd(true)}
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-primary text-on-primary text-xs font-display font-bold uppercase tracking-wider"
          >
            <Plus className="w-4 h-4" />
            Add Admin
          </button>
        }
      />

      {/* Admin Accounts Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
        {admins.map((adm) => (
          <div
            key={adm.id}
            className="p-5 rounded-3xl bg-surface-container-lowest/75 border border-outline/15 space-y-4 flex flex-col justify-between"
          >
            <div className="space-y-3">
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-center gap-3 min-w-0">
                  <div className="w-12 h-12 rounded-full bg-surface-container-highest border border-outline/20 flex items-center justify-center font-display font-bold text-sm text-primary shrink-0 overflow-hidden">
                    {adm.profileImage ? (
                      <img
                        src={adm.profileImage}
                        alt={`${adm.firstName} ${adm.lastName}`}
                        className="w-full h-full object-cover"
                      />
                    ) : (
                      (adm.firstName?.[0] || "A").toUpperCase()
                    )}
                  </div>
                  <div className="min-w-0">
                    <h3 className="font-display font-bold text-base text-on-surface truncate">
                      {adm.firstName} {adm.lastName}
                      {adm.id === currentUserId && (
                        <span className="ml-2 text-[10px] font-mono text-primary">
                          (YOU)
                        </span>
                      )}
                    </h3>
                    <p className="text-xs font-mono text-on-surface-variant truncate">
                      @{adm.username} · {adm.email}
                    </p>
                    <p className="text-[11px] font-semibold text-primary mt-0.5 truncate">
                      {adm.designation || "Administrator"}
                    </p>
                  </div>
                </div>
                <div className="flex flex-col items-end gap-1 shrink-0">
                  <span
                    className={`px-2 py-0.5 rounded text-[10px] font-mono font-bold ${
                      adm.isActive
                        ? "bg-emerald-500/15 text-emerald-400"
                        : "bg-error/15 text-error"
                    }`}
                  >
                    {adm.isActive ? "ACTIVE" : "DISABLED"}
                  </span>
                  <span
                    className={`px-2 py-0.5 rounded text-[9px] font-mono font-bold uppercase ${
                      (ROLE_META[normalizeAdminRole(adm.role)] || ROLE_META.STAFF).badgeClass
                    }`}
                  >
                    {(ROLE_META[normalizeAdminRole(adm.role)] || ROLE_META.STAFF).label}
                  </span>
                </div>
              </div>

              {adm.bio && (
                <p className="text-xs text-on-surface-variant line-clamp-2 leading-relaxed">
                  {adm.bio}
                </p>
              )}
            </div>

            <div className="space-y-3">
              <div className="grid grid-cols-3 gap-2 text-center bg-surface-container/60 p-2.5 rounded-xl text-xs">
                <div>
                  <p className="font-bold text-on-surface">{adm._count.posts}</p>
                  <p className="text-[10px] text-on-surface-variant">Posts</p>
                </div>
                <div>
                  <p className="font-bold text-on-surface">{adm._count.activities}</p>
                  <p className="text-[10px] text-on-surface-variant">Actions</p>
                </div>
                <div>
                  <p className="font-bold text-on-surface">{adm._count.sessions}</p>
                  <p className="text-[10px] text-on-surface-variant">Sessions</p>
                </div>
              </div>

              <div className="flex items-center justify-between gap-2 bg-surface-container/50 px-3 py-2 rounded-xl border border-outline/10">
                <div className="min-w-0 flex items-center gap-2">
                  <MonitorSmartphone className="w-3.5 h-3.5 text-primary shrink-0" />
                  <span className="text-[11px] font-mono text-on-surface-variant truncate">
                    {adm._count.sessions > 0
                      ? `${adm._count.sessions} active · ${adm.sessions?.[0]?.ipAddress || "Local"}`
                      : "No active sessions"}
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => setSessionModalAdminId(adm.id)}
                  className="text-[11px] font-bold text-primary hover:underline shrink-0 cursor-pointer"
                >
                  Manage ({adm._count.sessions})
                </button>
              </div>

              {adm.id !== currentUserId && (
                <div className="flex items-center justify-between gap-2 bg-surface-container/50 px-3 py-2 rounded-xl border border-outline/10">
                  <span className="text-[11px] font-semibold uppercase tracking-wider text-on-surface-variant">
                    Access Role
                  </span>
                  <StyledSelect
                    value={normalizeAdminRole(adm.role)}
                    onChange={(val) => handleRoleChange(adm, val)}
                    className="w-40"
                    options={ADMIN_ROLES.map((r) => ({
                      value: r,
                      label: ROLE_META[r].label,
                    }))}
                  />
                </div>
              )}

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setEditingAdmin(adm)}
                  className="flex-1 py-2 rounded-xl bg-surface-container border border-outline/20 text-xs font-bold text-on-surface hover:border-primary/40 hover:text-primary flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
                >
                  <Pencil className="w-3.5 h-3.5" /> Edit Profile
                </button>

                {adm.id !== currentUserId && (
                  <button
                    type="button"
                    onClick={() => handleToggle(adm)}
                    className="flex-1 py-2 rounded-xl bg-surface-container border border-outline/20 text-xs font-bold text-on-surface hover:border-primary/40 flex items-center justify-center gap-1.5 cursor-pointer"
                  >
                    {adm.isActive ? (
                      <>
                        <ShieldOff className="w-3.5 h-3.5 text-error" /> Deactivate
                      </>
                    ) : (
                      <>
                        <ShieldCheck className="w-3.5 h-3.5 text-emerald-400" /> Activate
                      </>
                    )}
                  </button>
                )}
              </div>
            </div>
          </div>
        ))}
      </div>

      {/* Activity Tracker */}
      <div className="rounded-3xl bg-surface-container-lowest/75 border border-outline/15 p-6 space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-2">
            <Activity className="w-5 h-5 text-primary" />
            <h2 className="font-display text-base font-bold uppercase tracking-wider text-on-surface">
              Global Admin Activity Tracker
            </h2>
          </div>
          <span className="text-[11px] font-mono font-bold text-on-surface-variant bg-surface-container px-3 py-1 rounded-full border border-outline/15">
            {filteredActivities.length} EVENT(S)
          </span>
        </div>

        {/* Search + 3 Filters */}
        <div className="bg-surface-container/60 border border-outline/15 rounded-2xl p-3 flex flex-col md:flex-row items-center gap-3 relative z-20">
          <div className="relative flex-1 w-full">
            <Search className="w-4 h-4 text-on-surface-variant absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              placeholder="Search action, summary, admin, or IP..."
              value={searchActivity}
              onChange={(e) => setSearchActivity(e.target.value)}
              className="w-full pl-10 pr-4 py-2.5 rounded-xl bg-surface-container-lowest border border-outline/20 text-xs sm:text-sm text-on-surface focus:border-primary focus:outline-none"
            />
          </div>

          <div className="flex flex-col sm:flex-row items-center gap-2.5 w-full md:w-auto">
            <StyledSelect
              value={filterAdmin}
              onChange={setFilterAdmin}
              icon={<Users className="w-4 h-4" />}
              className="w-full sm:w-44"
              placeholder="All Admins"
              options={[
                { value: "", label: "All Admins" },
                ...admins.map((a) => ({
                  value: a.id,
                  label: `${a.firstName} ${a.lastName}`,
                })),
              ]}
            />

            <StyledSelect
              value={filterEntity}
              onChange={setFilterEntity}
              icon={<Filter className="w-4 h-4" />}
              className="w-full sm:w-44"
              options={[
                { value: "ALL", label: "All Entities" },
                ...uniqueEntities.map((ent) => ({ value: ent, label: ent })),
              ]}
            />

            <StyledSelect
              value={sortOrder}
              onChange={setSortOrder}
              icon={<Calendar className="w-4 h-4" />}
              className="w-full sm:w-40"
              options={[
                { value: "NEWEST", label: "Newest First" },
                { value: "OLDEST", label: "Oldest First" },
              ]}
            />
          </div>
        </div>

        {paginatedActivities.length === 0 ? (
          <div className="py-12 text-center rounded-2xl bg-surface-container/40 border border-outline/10">
            <p className="text-sm font-bold text-on-surface">
              No activity logs found
            </p>
            {(searchActivity || filterAdmin || filterEntity !== "ALL") && (
              <button
                type="button"
                onClick={() => {
                  setSearchActivity("");
                  setFilterAdmin("");
                  setFilterEntity("ALL");
                }}
                className="mt-3 px-4 py-1.5 rounded-xl bg-primary/10 text-primary text-xs font-bold uppercase tracking-widest hover:bg-primary/20"
              >
                Clear Filters
              </button>
            )}
          </div>
        ) : (
          <div className="space-y-2.5">
            {paginatedActivities.map((act) => (
              <div
                key={act.id}
                className="p-3.5 rounded-2xl bg-surface-container/60 border border-outline/10 flex flex-wrap items-center justify-between gap-3"
              >
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="px-2 py-0.5 rounded bg-primary/15 text-primary font-mono text-[10px] font-bold">
                      {act.action}
                    </span>
                    <span className="text-xs font-bold text-on-surface">
                      {act.adminName || "Admin"}
                    </span>
                    <span className="text-[11px] font-mono text-on-surface-variant">
                      [{act.entityType}]
                    </span>
                  </div>
                  <p className="text-xs text-on-surface-variant mt-1">
                    {act.summary}
                  </p>
                </div>
                <div className="text-right font-mono text-[11px] text-on-surface-variant shrink-0">
                  <div>{format(new Date(act.createdAt), "MMM d, yyyy HH:mm:ss")}</div>
                  {act.ipAddress && <div>IP: {act.ipAddress}</div>}
                </div>
              </div>
            ))}
          </div>
        )}

        <DeskPaginationBar
          currentPage={currentPage}
          totalPages={totalPages}
          totalItems={filteredActivities.length}
          itemsPerPage={itemsPerPage}
          onPageChange={setCurrentPage}
          onItemsPerPageChange={setItemsPerPage}
        />
      </div>

      {showAdd && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 backdrop-blur-sm p-4">
          <form
            onSubmit={handleCreate}
            className="w-full max-w-lg rounded-3xl bg-surface-container border border-outline/20 p-6 space-y-4 shadow-2xl max-h-[90vh] overflow-y-auto"
          >
            <div className="flex items-center justify-between border-b border-outline/15 pb-3">
              <h3 className="font-display text-lg font-bold text-on-surface">
                Add Administrator
              </h3>
              <button
                type="button"
                onClick={() => {
                  flushPendingUploads();
                  setShowAdd(false);
                  setNewProfileImage("");
                  setNewAdminRole("MARKETING");
                }}
                className="p-1.5 rounded-lg hover:bg-surface-container-high text-on-surface-variant"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-4 rounded-2xl bg-surface-container-lowest/80 border border-outline/15">
              <CroppedImageUploader
                value={newProfileImage}
                onChange={setNewProfileImage}
                folder="profiles"
                label="Profile Picture (1:1 Circular)"
                hint="Upload & crop square portrait"
                defaultAspect={1}
                circularCrop
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <input
                type="text"
                name="firstName"
                required
                placeholder="First Name *"
                className="px-3 py-2.5 rounded-xl bg-surface-container-lowest border border-outline/20 text-sm text-on-surface"
              />
              <input
                type="text"
                name="lastName"
                placeholder="Last Name"
                className="px-3 py-2.5 rounded-xl bg-surface-container-lowest border border-outline/20 text-sm text-on-surface"
              />
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <input
                type="text"
                name="username"
                required
                placeholder="Username *"
                className="w-full px-3.5 py-2.5 rounded-xl bg-surface-container-lowest border border-outline/20 text-sm font-mono text-on-surface"
              />
              <input
                type="text"
                name="designation"
                placeholder="Position (e.g. Editor)"
                className="w-full px-3.5 py-2.5 rounded-xl bg-surface-container-lowest border border-outline/20 text-sm text-on-surface"
              />
            </div>
            <input
              type="email"
              name="email"
              required
              placeholder="Email *"
              className="w-full px-3.5 py-2.5 rounded-xl bg-surface-container-lowest border border-outline/20 text-sm text-on-surface"
            />
            <textarea
              name="bio"
              rows={2}
              placeholder="Short bio (optional)"
              className="w-full px-3.5 py-2.5 rounded-xl bg-surface-container-lowest border border-outline/20 text-xs text-on-surface"
            />
            <div>
              <label className="block text-[11px] font-semibold uppercase tracking-wider text-on-surface-variant mb-1.5">
                Role &amp; Access Level *
              </label>
              <StyledSelect
                name="role"
                value={newAdminRole}
                onChange={setNewAdminRole}
                icon={<ShieldCheck className="w-4 h-4 text-primary" />}
                menuPlacement="top"
                options={ADMIN_ROLES.map((r) => ({
                  value: r,
                  label: `${ROLE_META[r].label} — ${ROLE_META[r].summary}`,
                }))}
              />
            </div>
            <input
              type="password"
              name="password"
              required
              placeholder="Password (8+ chars, upper, lower, digit) *"
              className="w-full px-3.5 py-2.5 rounded-xl bg-surface-container-lowest border border-outline/20 text-sm text-on-surface"
            />
            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                disabled={savingAdmin}
                onClick={() => {
                  flushPendingUploads();
                  setShowAdd(false);
                  setNewProfileImage("");
                  setNewAdminRole("MARKETING");
                }}
                className="px-4 py-2 rounded-xl bg-surface-container-high text-xs font-semibold text-on-surface disabled:opacity-40"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={savingAdmin}
                className="inline-flex items-center gap-1.5 px-5 py-2 rounded-xl bg-primary text-on-primary text-xs font-bold disabled:opacity-50"
              >
                {savingAdmin && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                {savingAdmin ? "Creating..." : "Create Admin"}
              </button>
            </div>
          </form>
        </div>
      )}

      <SessionsManagerModal
        isOpen={Boolean(sessionModalAdminId)}
        onClose={() => setSessionModalAdminId(null)}
        focusAdminId={sessionModalAdminId}
        currentUserId={currentUserId}
        currentSessionId={currentSessionId}
        initialAdminsData={admins}
        onSessionChange={(adminId, revokedSessionId, keptCurrent) => {
          setAdmins((prev) =>
            prev.map((a) => {
              if (a.id !== adminId) return a;
              const nextSessions = revokedSessionId
                ? (a.sessions || []).filter((s) => s.id !== revokedSessionId)
                : keptCurrent
                  ? (a.sessions || []).filter((s) => s.id === currentSessionId)
                  : [];
              return {
                ...a,
                sessions: nextSessions,
                _count: { ...a._count, sessions: nextSessions.length },
              };
            })
          );
          router.refresh();
        }}
      />

      <ProfileEditModal
        isOpen={Boolean(editingAdmin)}
        onClose={() => setEditingAdmin(null)}
        initialUser={editingAdmin}
        mode="admin"
        onSaved={(updated) => {
          if (!updated) return;
          setAdmins((prev) =>
            prev.map((a) =>
              a.id === updated.id ? { ...a, ...updated } : a
            )
          );
        }}
      />
    </div>
  );
}
