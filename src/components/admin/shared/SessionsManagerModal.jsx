"use client";

import { useState, useEffect, useCallback } from "react";
import { useRouter } from "next/navigation";
import {
  MonitorSmartphone,
  Users,
  ShieldAlert,
  Clock,
  Globe,
  RefreshCw,
  X,
  Trash2,
} from "lucide-react";
import {
  getAllAdminsSessions,
  revokeAdminSessionById,
  revokeAllSessionsForAdmin,
} from "@/actions/admins";
import {
  getActiveSessions,
  revokeSession,
  revokeAllSessions,
} from "@/actions/auth";
import toast from "react-hot-toast";

export function parseDeviceLabel(ua = "") {
  const s = String(ua || "");
  if (!s) return "Unknown Device";
  let browser = "Browser";
  if (s.includes("Edg/")) browser = "Edge";
  else if (s.includes("Chrome/") && !s.includes("Chromium")) browser = "Chrome";
  else if (s.includes("Firefox/")) browser = "Firefox";
  else if (s.includes("Safari/") && !s.includes("Chrome/")) browser = "Safari";
  else if (s.includes("curl")) browser = "cURL";

  let os = "Unknown OS";
  if (s.includes("Android")) os = "Android";
  else if (s.includes("iPhone") || s.includes("iPad")) os = "iOS";
  else if (s.includes("Windows")) os = "Windows";
  else if (s.includes("Mac OS")) os = "macOS";
  else if (s.includes("Linux")) os = "Linux";

  return `${browser} · ${os}`;
}

function formatIstShort(dt) {
  if (!dt) return "Just now";
  try {
    return new Intl.DateTimeFormat("en-IN", {
      timeZone: "Asia/Kolkata",
      month: "short",
      day: "numeric",
      hour: "2-digit",
      minute: "2-digit",
      hour12: true,
    }).format(new Date(dt));
  } catch {
    return "";
  }
}

export default function SessionsManagerModal({
  isOpen,
  onClose,
  initialMode = "all", // 'mine' | 'all'
  focusAdminId = null, // When set, filters/shows that specific admin's sessions
  currentUserId = null,
  currentSessionId = null,
  initialAdminsData = null,
  isSuperAdmin = true,
  currentUserProfile = null,
  onSessionChange = null,
}) {
  const router = useRouter();
  const [tab, setTab] = useState(isSuperAdmin ? initialMode : "mine");
  const [loading, setLoading] = useState(false);
  const [admins, setAdmins] = useState([]);
  const [resolvedUserId, setResolvedUserId] = useState(currentUserId);
  const [resolvedSessionId, setResolvedSessionId] = useState(currentSessionId);
  const [busyId, setBusyId] = useState("");

  useEffect(() => {
    setTab(isSuperAdmin ? initialMode : "mine");
  }, [initialMode, isOpen, isSuperAdmin]);

  const loadSessions = useCallback(async () => {
    setLoading(true);
    try {
      if (isSuperAdmin) {
        const res = await getAllAdminsSessions();
        if (res.success) {
          setAdmins(res.admins || []);
          setResolvedUserId(res.currentUserId || currentUserId);
          setResolvedSessionId(res.currentSessionId || currentSessionId);
        } else {
          toast.error(res.error || "Failed to load sessions");
        }
      } else {
        const res = await getActiveSessions();
        if (res.success) {
          const selfId = currentUserId || "self";
          setResolvedUserId(selfId);
          setResolvedSessionId(res.currentSessionId || currentSessionId);
          setAdmins([
            {
              id: selfId,
              firstName: currentUserProfile?.firstName || "My",
              lastName: currentUserProfile?.lastName || "Account",
              username: currentUserProfile?.username || "me",
              designation: currentUserProfile?.designation || "",
              profileImage: currentUserProfile?.profileImage || null,
              isActive: true,
              sessions: res.sessions || [],
            },
          ]);
        } else {
          toast.error(res.error || "Failed to load sessions");
        }
      }
    } catch {
      toast.error("Failed to load sessions");
    } finally {
      setLoading(false);
    }
  }, [currentUserId, currentSessionId, isSuperAdmin, currentUserProfile]);

  useEffect(() => {
    if (!isOpen) return;
    if (initialAdminsData && Array.isArray(initialAdminsData)) {
      setAdmins(initialAdminsData);
      setResolvedUserId(currentUserId);
      setResolvedSessionId(currentSessionId);
    }
    loadSessions();
  }, [isOpen, initialAdminsData, currentUserId, currentSessionId, loadSessions]);

  if (!isOpen) return null;

  const myAdmin = admins.find((a) => a.id === resolvedUserId);
  const focusedAdmin = focusAdminId
    ? admins.find((a) => a.id === focusAdminId)
    : null;

  const visibleGroups = focusedAdmin
    ? [focusedAdmin]
    : tab === "mine"
      ? myAdmin
        ? [myAdmin]
        : []
      : admins;

  const totalVisibleSessions = visibleGroups.reduce(
    (sum, a) => sum + (a.sessions?.length || 0),
    0
  );

  const handleRevokeOne = async (adminId, sessionId) => {
    if (busyId) return;
    const isSelfWindow = sessionId === resolvedSessionId;
    if (
      isSelfWindow &&
      !window.confirm(
        "Revoke your CURRENT window session? You will be signed out immediately."
      )
    ) {
      return;
    }

    setBusyId(sessionId);
    try {
      const res = isSuperAdmin
        ? await revokeAdminSessionById(sessionId)
        : await revokeSession(sessionId);
      if (res.success) {
        if (res.revokedCurrent || isSelfWindow) {
          toast.success("Current session closed. Redirecting to login...");
          onClose?.();
          router.push("/desk/login");
          router.refresh();
          return;
        }
        setAdmins((prev) =>
          prev.map((a) =>
            a.id === adminId
              ? { ...a, sessions: (a.sessions || []).filter((s) => s.id !== sessionId) }
              : a
          )
        );
        toast.success("Session revoked");
        onSessionChange?.(adminId, sessionId, false);
      } else {
        toast.error(res.error || "Failed to revoke session");
      }
    } finally {
      setBusyId("");
    }
  };

  const handleRevokeAllForAdmin = async (adminId) => {
    if (busyId) return;
    const isSelf = adminId === resolvedUserId;
    const confirmMsg = isSelf
      ? "Revoke all other windows/devices for your account (keeping this current window active)?"
      : "Revoke ALL active sessions for this administrator? They will be signed out everywhere.";
    if (!window.confirm(confirmMsg)) return;

    setBusyId(`bulk-${adminId}`);
    try {
      const res = isSuperAdmin
        ? await revokeAllSessionsForAdmin(adminId, { keepCurrent: isSelf })
        : await revokeAllSessions();
      if (res.success) {
        setAdmins((prev) =>
          prev.map((a) =>
            a.id === adminId
              ? {
                  ...a,
                  sessions: isSelf
                    ? (a.sessions || []).filter((s) => s.id === resolvedSessionId)
                    : [],
                }
              : a
          )
        );
        toast.success(`Revoked ${res.count || 0} session(s)`);
        onSessionChange?.(adminId, null, isSelf);
      } else {
        toast.error(res.error || "Failed to revoke sessions");
      }
    } finally {
      setBusyId("");
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 backdrop-blur-sm p-4">
      <div className="w-full max-w-2xl rounded-3xl bg-surface-container border border-outline/20 shadow-2xl overflow-hidden flex flex-col max-h-[86vh]">
        {/* Header */}
        <div className="px-6 py-4 border-b border-outline/15 flex items-center justify-between gap-3 bg-surface-container-low/80 shrink-0">
          <div>
            <h3 className="font-display text-lg font-extrabold text-on-surface flex items-center gap-2">
              <MonitorSmartphone className="w-5 h-5 text-primary" />
              {focusedAdmin
                ? `Active Sessions — ${focusedAdmin.firstName} ${focusedAdmin.lastName}`
                : "Active Device & Window Sessions"}
            </h3>
            <p className="text-[11px] font-mono text-on-surface-variant mt-0.5">
              {totalVisibleSessions} live session(s) · Separate browsers/incognito/devices get independent sessions
            </p>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={loadSessions}
              disabled={loading}
              className="p-2 rounded-xl bg-surface-container border border-outline/15 text-on-surface-variant hover:text-primary cursor-pointer"
              title="Refresh sessions"
            >
              <RefreshCw className={`w-4 h-4 ${loading ? "animate-spin" : ""}`} />
            </button>
            <button
              type="button"
              onClick={onClose}
              className="p-2 rounded-xl hover:bg-surface-container-high text-on-surface-variant"
              aria-label="Close modal"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Mode Tabs (only when opened globally from top navbar) */}
        {!focusedAdmin && (
          <div className="px-6 py-2.5 border-b border-outline/10 flex items-center gap-2 bg-surface-container-lowest/50 shrink-0">
            <button
              type="button"
              onClick={() => setTab("mine")}
              className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl text-xs font-bold transition-colors cursor-pointer ${
                tab === "mine"
                  ? "bg-primary text-on-primary"
                  : "text-on-surface-variant hover:text-on-surface bg-surface-container"
              }`}
            >
              <MonitorSmartphone className="w-3.5 h-3.5" />
              My Sessions ({myAdmin?.sessions?.length || 0})
            </button>
            {isSuperAdmin && (
              <button
                type="button"
                onClick={() => setTab("all")}
                className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl text-xs font-bold transition-colors cursor-pointer ${
                  tab === "all"
                    ? "bg-primary text-on-primary"
                    : "text-on-surface-variant hover:text-on-surface bg-surface-container"
                }`}
              >
                <Users className="w-3.5 h-3.5" />
                All Team Admins ({admins.reduce((s, a) => s + (a.sessions?.length || 0), 0)})
              </button>
            )}
          </div>
        )}

        {/* Scrollable Sessions List */}
        <div className="flex-1 overflow-y-auto p-6 space-y-5">
          {loading && admins.length === 0 ? (
            <div className="py-12 text-center text-xs font-mono text-on-surface-variant">
              Scanning live sessions...
            </div>
          ) : visibleGroups.length === 0 ? (
            <div className="py-12 text-center text-sm text-on-surface-variant">
              No active sessions found.
            </div>
          ) : (
            visibleGroups.map((adm) => {
              const list = adm.sessions || [];
              const isSelf = adm.id === resolvedUserId;
              const revocableCount = isSelf
                ? list.filter((s) => s.id !== resolvedSessionId).length
                : list.length;

              return (
                <div
                  key={adm.id}
                  className="rounded-2xl bg-surface-container-lowest/75 border border-outline/15 p-4 space-y-3"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2 pb-2 border-b border-outline/10">
                    <div className="flex items-center gap-2.5 min-w-0">
                      <div className="w-8 h-8 rounded-full bg-primary/15 text-primary flex items-center justify-center text-xs font-bold overflow-hidden shrink-0">
                        {adm.profileImage ? (
                          <img
                            src={adm.profileImage}
                            alt={adm.firstName}
                            className="w-full h-full object-cover"
                          />
                        ) : (
                          (adm.firstName?.[0] || "A").toUpperCase()
                        )}
                      </div>
                      <div className="min-w-0">
                        <p className="text-sm font-bold text-on-surface truncate">
                          {adm.firstName} {adm.lastName}{" "}
                          {isSelf && (
                            <span className="text-[10px] font-mono text-primary">(YOU)</span>
                          )}
                        </p>
                        <p className="text-[11px] font-mono text-on-surface-variant">
                          @{adm.username} · {list.length} active window{list.length === 1 ? "" : "s"}
                        </p>
                      </div>
                    </div>

                    {revocableCount > 0 && (
                      <button
                        type="button"
                        disabled={busyId === `bulk-${adm.id}`}
                        onClick={() => handleRevokeAllForAdmin(adm.id)}
                        className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-error/10 text-error hover:bg-error hover:text-white text-[11px] font-bold transition-colors cursor-pointer disabled:opacity-40"
                      >
                        <ShieldAlert className="w-3.5 h-3.5" />
                        {isSelf ? "Revoke Other Windows" : "Revoke All"}
                      </button>
                    )}
                  </div>

                  {list.length === 0 ? (
                    <p className="text-xs text-on-surface-variant italic py-2">
                      No active browser sessions.
                    </p>
                  ) : (
                    <div className="space-y-2 max-h-64 overflow-y-auto pr-1">
                      {list.map((s) => {
                        const isCurrent = s.id === resolvedSessionId;
                        return (
                          <div
                            key={s.id}
                            className={`p-3 rounded-xl border flex flex-wrap items-center justify-between gap-3 ${
                              isCurrent
                                ? "bg-primary/8 border-primary/30"
                                : "bg-surface-container/60 border-outline/10"
                            }`}
                          >
                            <div className="min-w-0 flex-1 space-y-1">
                              <div className="flex flex-wrap items-center gap-2">
                                <span
                                  className="text-xs font-bold text-on-surface"
                                  title={s.device}
                                >
                                  {parseDeviceLabel(s.device)}
                                </span>
                                {isCurrent && (
                                  <span className="px-2 py-0.5 rounded bg-emerald-500/15 text-emerald-400 text-[9px] font-mono font-bold uppercase">
                                    Current Window
                                  </span>
                                )}
                                {typeof s.rotationCount === "number" && s.rotationCount > 0 && (
                                  <span className="px-2 py-0.5 rounded bg-surface-container-high text-on-surface-variant text-[9px] font-mono">
                                    Rotated {s.rotationCount}×
                                  </span>
                                )}
                              </div>
                              <div className="flex flex-wrap items-center gap-3 text-[11px] font-mono text-on-surface-variant">
                                <span className="inline-flex items-center gap-1">
                                  <Globe className="w-3 h-3 text-primary" />
                                  {s.ipAddress || "Unknown IP"}
                                </span>
                                <span className="inline-flex items-center gap-1">
                                  <Clock className="w-3 h-3 text-primary" />
                                  Last active: {formatIstShort(s.lastActive)}
                                </span>
                              </div>
                            </div>

                            <button
                              type="button"
                              disabled={busyId === s.id}
                              onClick={() => handleRevokeOne(adm.id, s.id)}
                              className={`inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-bold transition-colors cursor-pointer disabled:opacity-40 ${
                                isCurrent
                                  ? "bg-surface-container-highest text-on-surface hover:bg-error hover:text-white"
                                  : "bg-error/15 text-error hover:bg-error hover:text-white"
                              }`}
                              title={
                                isCurrent
                                  ? "Close this window's active session"
                                  : "Revoke this window session immediately"
                              }
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                              {isCurrent ? "Close This" : "Revoke"}
                            </button>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>
              );
            })
          )}
        </div>
      </div>
    </div>
  );
}
