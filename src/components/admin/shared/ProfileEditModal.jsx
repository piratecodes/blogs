"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { Loader2, Save, X, UserCog } from "lucide-react";
import CroppedImageUploader from "./CroppedImageUploader";
import { updateProfile } from "@/actions/auth";
import { updateAdminUser } from "@/actions/admins";
import { useDeskTheme } from "@/components/admin/layout/DeskThemeContext";
import {
  commitAndFlushPendingUploads,
  flushPendingUploads,
} from "@/lib/client-media";
import toast from "react-hot-toast";

export default function ProfileEditModal({
  isOpen,
  onClose,
  initialUser,
  mode = "self",
  onSaved,
}) {
  const router = useRouter();
  const { isLocked, workspaceDefault } = useDeskTheme();
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState({
    firstName: "",
    lastName: "",
    username: "",
    email: "",
    designation: "",
    bio: "",
    profileImage: "",
    deskThemeMode: "INHERIT",
  });

  useEffect(() => {
    if (isOpen && initialUser) {
      setForm({
        firstName: initialUser.firstName || "",
        lastName: initialUser.lastName || "",
        username: initialUser.username || "",
        email: initialUser.email || "",
        designation: initialUser.designation || "Administrator",
        bio: initialUser.bio || "",
        profileImage: initialUser.profileImage || "",
        deskThemeMode: initialUser.deskThemeMode || "INHERIT",
      });
    }
  }, [isOpen, initialUser]);

  if (!isOpen || !initialUser) return null;

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      const fd = new FormData();
      if (mode === "admin") fd.append("id", initialUser.id);
      fd.append("firstName", form.firstName);
      fd.append("lastName", form.lastName);
      fd.append("username", form.username);
      fd.append("email", form.email);
      fd.append("designation", form.designation);
      fd.append("bio", form.bio);
      fd.append("profileImage", form.profileImage || "");
      if (mode === "self" && !isLocked) {
        fd.append("deskThemeMode", form.deskThemeMode || "INHERIT");
      }

      const res =
        mode === "admin" ? await updateAdminUser(fd) : await updateProfile(fd);

      if (res.success) {
        commitAndFlushPendingUploads(form.profileImage);
        toast.success(
          mode === "admin"
            ? `Updated profile for ${form.firstName}`
            : "Your profile has been updated!"
        );
        onSaved?.(res.user || res.admin);
        router.refresh();
        onClose();
      } else {
        toast.error(res.error || "Failed to update profile");
      }
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 backdrop-blur-sm p-4">
      <div className="w-full max-w-lg rounded-3xl bg-surface-container border border-outline/20 p-6 shadow-2xl max-h-[90vh] overflow-y-auto space-y-5">
        <div className="flex items-center justify-between border-b border-outline/15 pb-3.5">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-primary/15 text-primary flex items-center justify-center">
              <UserCog className="w-4 h-4" />
            </div>
            <div>
              <h3 className="font-display text-lg font-bold text-on-surface">
                {mode === "admin" ? "Edit Team Profile" : "Edit Your Profile"}
              </h3>
              <p className="text-[11px] text-on-surface-variant">
                Update avatar, position, bio, and account details.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => {
              flushPendingUploads();
              onClose();
            }}
            className="p-2 rounded-xl hover:bg-surface-container-high text-on-surface-variant"
            aria-label="Close modal"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="p-4 rounded-2xl bg-surface-container-lowest/80 border border-outline/15">
            <CroppedImageUploader
              value={form.profileImage || ""}
              onChange={(url) => setForm((prev) => ({ ...prev, profileImage: url }))}
              folder="profiles"
              label="Profile Picture (1:1 Circular)"
              hint="Upload & crop square portrait — stored on Cloudinary"
              defaultAspect={1}
              circularCrop
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-[11px] font-semibold uppercase tracking-wider text-on-surface-variant mb-1">
                First Name *
              </label>
              <input
                type="text"
                required
                value={form.firstName}
                onChange={(e) =>
                  setForm((prev) => ({ ...prev, firstName: e.target.value }))
                }
                className="w-full px-3.5 py-2.5 rounded-xl bg-surface-container-lowest border border-outline/20 text-sm text-on-surface"
              />
            </div>
            <div>
              <label className="block text-[11px] font-semibold uppercase tracking-wider text-on-surface-variant mb-1">
                Last Name
              </label>
              <input
                type="text"
                value={form.lastName}
                onChange={(e) =>
                  setForm((prev) => ({ ...prev, lastName: e.target.value }))
                }
                className="w-full px-3.5 py-2.5 rounded-xl bg-surface-container-lowest border border-outline/20 text-sm text-on-surface"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-[11px] font-semibold uppercase tracking-wider text-on-surface-variant mb-1">
                Username *
              </label>
              <input
                type="text"
                required
                value={form.username}
                onChange={(e) =>
                  setForm((prev) => ({ ...prev, username: e.target.value }))
                }
                className="w-full px-3.5 py-2.5 rounded-xl bg-surface-container-lowest border border-outline/20 text-sm font-mono text-on-surface"
              />
            </div>
            <div>
              <label className="block text-[11px] font-semibold uppercase tracking-wider text-on-surface-variant mb-1">
                Position / Designation
              </label>
              <input
                type="text"
                value={form.designation}
                onChange={(e) =>
                  setForm((prev) => ({ ...prev, designation: e.target.value }))
                }
                placeholder="e.g. Managing Editor, Director"
                className="w-full px-3.5 py-2.5 rounded-xl bg-surface-container-lowest border border-outline/20 text-sm text-on-surface"
              />
            </div>
          </div>

          <div>
            <label className="block text-[11px] font-semibold uppercase tracking-wider text-on-surface-variant mb-1">
              Email Address *
            </label>
            <input
              type="email"
              required
              value={form.email}
              onChange={(e) =>
                setForm((prev) => ({ ...prev, email: e.target.value }))
              }
              className="w-full px-3.5 py-2.5 rounded-xl bg-surface-container-lowest border border-outline/20 text-sm text-on-surface"
            />
          </div>

          <div>
            <label className="block text-[11px] font-semibold uppercase tracking-wider text-on-surface-variant mb-1">
              Bio
            </label>
            <textarea
              rows={3}
              value={form.bio}
              onChange={(e) =>
                setForm((prev) => ({ ...prev, bio: e.target.value }))
              }
              placeholder="Short bio or role summary..."
              className="w-full px-3.5 py-2.5 rounded-xl bg-surface-container-lowest border border-outline/20 text-xs text-on-surface"
            />
          </div>

          {mode === "self" && (
            <div className="p-3.5 rounded-2xl bg-surface-container-lowest border border-outline/15 space-y-2">
              <div className="flex items-center justify-between gap-2">
                <label className="text-[11px] font-semibold uppercase tracking-wider text-on-surface-variant">
                  Personal Desk Theme
                </label>
                <span className="text-[10px] font-mono text-on-surface-variant">
                  Workspace: {workspaceDefault === "DEFAULT" ? "Default" : "Brand"}
                </span>
              </div>
              {isLocked ? (
                <p className="text-[11px] text-on-surface-variant">
                  Locked to Workspace Default by your Super Admin.
                </p>
              ) : (
                <div className="grid grid-cols-3 gap-1.5">
                  {[
                    { value: "INHERIT", label: "Workspace Default" },
                    { value: "BRAND", label: "Brand Optimised" },
                    { value: "DEFAULT", label: "Default Dark" },
                  ].map((opt) => (
                    <button
                      key={opt.value}
                      type="button"
                      onClick={() =>
                        setForm((prev) => ({ ...prev, deskThemeMode: opt.value }))
                      }
                      className={`px-2 py-2 rounded-xl text-[11px] font-semibold border transition-colors cursor-pointer ${
                        form.deskThemeMode === opt.value
                          ? "bg-primary/15 border-primary/40 text-primary"
                          : "bg-surface-container border-outline/15 text-on-surface-variant hover:text-on-surface"
                      }`}
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>
              )}
            </div>
          )}

          <div className="flex justify-end gap-2 pt-2 border-t border-outline/10">
            <button
              type="button"
              onClick={() => {
                flushPendingUploads();
                onClose();
              }}
              className="px-4 py-2.5 rounded-xl bg-surface-container-high text-xs font-semibold text-on-surface"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-primary text-on-primary text-xs font-bold hover:bg-primary-container transition-colors"
            >
              {saving ? (
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
              ) : (
                <Save className="w-3.5 h-3.5" />
              )}
              {saving ? "Saving..." : "Save Profile"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
