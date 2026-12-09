"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Menu, ExternalLink, LogOut, KeyRound, MonitorSmartphone } from "lucide-react";
import { useSidebar } from "./SidebarContext";
import DeskBrandMark from "@/components/admin/shared/DeskBrandMark";
import DeskThemeToggle from "@/components/admin/shared/DeskThemeToggle";
import ProfileEditModal from "@/components/admin/shared/ProfileEditModal";
import SessionsManagerModal from "@/components/admin/shared/SessionsManagerModal";
import { logout, changePassword } from "@/actions/auth";
import toast from "react-hot-toast";

export default function DeskTopNav({ user }) {
  const { setIsOpen, profileModalOpen, setProfileModalOpen } = useSidebar();
  const router = useRouter();
  const [showPassModal, setShowPassModal] = useState(false);
  const [showSessionsModal, setShowSessionsModal] = useState(false);
  const [passPending, setPassPending] = useState(false);

  const handleLogout = async () => {
    await logout();
    toast.success("Logged out");
    router.push("/desk/login");
    router.refresh();
  };

  const openSessions = () => {
    setShowSessionsModal(true);
  };

  const handlePasswordSubmit = async (e) => {
    e.preventDefault();
    const fd = new FormData(e.currentTarget);
    if (fd.get("newPassword") !== fd.get("confirmPassword")) {
      toast.error("New password and confirm password do not match.");
      return;
    }
    setPassPending(true);
    try {
      const res = await changePassword(fd);
      if (res.success) {
        toast.success("Password updated");
        setShowPassModal(false);
      } else {
        toast.error(res.error || "Failed to update password");
      }
    } catch {
      toast.error("Failed to update password");
    } finally {
      setPassPending(false);
    }
  };

  return (
    <>
      <header className="sticky top-0 z-30 h-16 px-3 sm:px-4 lg:px-8 flex items-center justify-between gap-2 bg-surface-container-lowest/70 backdrop-blur-2xl border-b border-outline/10 lg:rounded-l-4xl">
        <div className="flex items-center gap-2.5 sm:gap-3 min-w-0">
          <button
            type="button"
            onClick={() => setIsOpen(true)}
            className="lg:hidden p-2 rounded-xl bg-surface-container border border-outline/15 text-on-surface hover:text-primary"
            aria-label="Open menu"
          >
            <Menu className="w-5 h-5" />
          </button>
          <div className="lg:hidden min-w-0">
            <DeskBrandMark variant="compact" />
          </div>
          <span className="hidden lg:inline-flex items-center gap-2 text-xs font-mono text-on-surface-variant">
            <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
            ONLINE // {user?.username}
          </span>
        </div>

        <div className="flex items-center gap-1.5 sm:gap-2.5 shrink-0">
          <DeskThemeToggle compact />

          <Link
            href="/"
            target="_blank"
            className="inline-flex items-center gap-1.5 px-2.5 sm:px-3 py-1.5 rounded-xl bg-surface-container border border-outline/15 text-xs font-semibold text-on-surface hover:border-primary/40 hover:text-primary transition-colors"
          >
            <ExternalLink className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">View Live Site</span>
          </Link>

          <button
            type="button"
            onClick={() => setProfileModalOpen(true)}
            className="inline-flex items-center gap-2 px-2.5 py-1.5 rounded-xl bg-surface-container border border-outline/15 text-xs font-semibold text-on-surface hover:border-primary/40 hover:text-primary transition-colors cursor-pointer"
            title="Edit Profile"
          >
            <span className="w-5 h-5 rounded-full bg-primary/15 text-primary flex items-center justify-center text-[10px] font-bold overflow-hidden shrink-0">
              {user?.profileImage ? (
                <img
                  src={user.profileImage}
                  alt={user.firstName || "Profile"}
                  className="w-full h-full object-cover"
                />
              ) : (
                (user?.firstName?.[0] || "A").toUpperCase()
              )}
            </span>
            <span className="hidden md:inline">Profile</span>
          </button>

          <button
            type="button"
            onClick={openSessions}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-surface-container border border-outline/15 text-xs font-semibold text-on-surface-variant hover:text-on-surface"
            title="Active Sessions"
          >
            <MonitorSmartphone className="w-3.5 h-3.5" />
            <span className="hidden md:inline">Sessions</span>
          </button>

          <button
            type="button"
            onClick={() => setShowPassModal(true)}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-surface-container border border-outline/15 text-xs font-semibold text-on-surface-variant hover:text-on-surface"
            title="Change Password"
          >
            <KeyRound className="w-3.5 h-3.5" />
            <span className="hidden md:inline">Password</span>
          </button>

          <button
            type="button"
            onClick={handleLogout}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-error/15 border border-error/30 text-xs font-semibold text-error hover:bg-error hover:text-white transition-colors"
          >
            <LogOut className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">Sign Out</span>
          </button>
        </div>
      </header>

      {/* Change Password Modal */}
      {showPassModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-sm p-4">
          <div className="w-full max-w-md rounded-2xl bg-surface-container border border-outline/20 p-6 shadow-2xl">
            <h3 className="font-display text-lg font-bold text-on-surface mb-4">
              Change Password
            </h3>
            <form onSubmit={handlePasswordSubmit} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-on-surface-variant mb-1">
                  Current Password
                </label>
                <input
                  type="password"
                  name="currentPassword"
                  autoComplete="current-password"
                  required
                  className="w-full px-3.5 py-2.5 rounded-xl bg-surface-container-lowest border border-outline/20 text-sm text-on-surface"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-on-surface-variant mb-1">
                  New Password
                </label>
                <input
                  type="password"
                  name="newPassword"
                  autoComplete="new-password"
                  required
                  className="w-full px-3.5 py-2.5 rounded-xl bg-surface-container-lowest border border-outline/20 text-sm text-on-surface"
                />
                <p className="text-[11px] text-on-surface-variant mt-1">
                  Minimum 8 characters with uppercase, lowercase, and at least one number.
                </p>
              </div>
              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-on-surface-variant mb-1">
                  Confirm New Password
                </label>
                <input
                  type="password"
                  name="confirmPassword"
                  autoComplete="new-password"
                  required
                  className="w-full px-3.5 py-2.5 rounded-xl bg-surface-container-lowest border border-outline/20 text-sm text-on-surface"
                />
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShowPassModal(false)}
                  className="px-4 py-2 rounded-xl text-xs font-semibold bg-surface-container-high text-on-surface"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={passPending}
                  className="px-4 py-2 rounded-xl text-xs font-bold bg-primary text-on-primary"
                >
                  {passPending ? "Saving..." : "Update Password"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Sessions Modal (Own Windows; Super Admins also see All Team Admins) */}
      <SessionsManagerModal
        isOpen={showSessionsModal}
        onClose={() => setShowSessionsModal(false)}
        initialMode="mine"
        currentUserId={user?.id}
        isSuperAdmin={user?.role === "SUPER_ADMIN"}
        currentUserProfile={user}
      />
      {/* Edit Own Profile Modal */}
      <ProfileEditModal
        isOpen={profileModalOpen}
        onClose={() => setProfileModalOpen(false)}
        initialUser={user}
        mode="self"
      />
    </>
  );
}
