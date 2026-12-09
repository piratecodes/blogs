"use client";

import { useState } from "react";
import { Settings, Save, Loader2 } from "lucide-react";
import DeskPageHero from "@/components/admin/layout/DeskPageHero";
import ToggleSwitch from "@/components/shared/ToggleSwitch";
import { updateCompanySettings } from "@/actions/settings";
import toast from "react-hot-toast";

export default function CompanySettingsClient({ initialSettings }) {
  const [saving, setSaving] = useState(false);
  const [browserUpdateEnabled, setBrowserUpdateEnabled] = useState(
    initialSettings?.browserUpdateEnabled ?? true
  );

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      const fd = new FormData(e.currentTarget);
      const res = await updateCompanySettings(fd);
      if (res.success) {
        toast.success("Company settings updated!");
      } else {
        toast.error(res.error || "Failed to update");
      }
    } catch {
      toast.error("Failed to update settings");
    } finally {
      setSaving(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-8 pb-12">
      <DeskPageHero
        title="Company & Platform Settings"
        description="Contact details, social links, Google Tag Manager ID, and Browser-Update notification toggle."
        iconNode={<Settings className="w-6 h-6 text-primary" />}
        actions={
          <button
            type="submit"
            disabled={saving}
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-primary text-on-primary text-xs font-display font-bold uppercase tracking-wider hover:bg-primary-container"
          >
            {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
            Save Settings
          </button>
        }
      />

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="rounded-3xl bg-surface-container-lowest/75 border border-outline/15 p-6 space-y-4">
          <h2 className="font-display text-sm font-bold uppercase tracking-widest text-on-surface">
            Contact Channels
          </h2>
          {[
            ["email", "Contact Email", "hello@example.com"],
            ["phone", "Phone Number", "+91 ..."],
            ["whatsapp", "WhatsApp Number / Link", "+91 ..."],
            ["address", "Office Address", "Kolkata, India"],
            ["businessHours", "Business Hours", "Mon - Fri // 09:30 - 18:30 IST"],
          ].map(([name, label, placeholder]) => (
            <div key={name}>
              <label className="block text-xs font-semibold uppercase tracking-wider text-on-surface-variant mb-1">
                {label}
              </label>
              <input
                type="text"
                name={name}
                defaultValue={initialSettings?.[name] || ""}
                placeholder={placeholder}
                className="w-full px-3.5 py-2.5 rounded-xl bg-surface-container border border-outline/20 text-sm text-on-surface"
              />
            </div>
          ))}
        </div>

        <div className="rounded-3xl bg-surface-container-lowest/75 border border-outline/15 p-6 space-y-4">
          <h2 className="font-display text-sm font-bold uppercase tracking-widest text-on-surface">
            Social Profiles & Integrations
          </h2>
          {[
            ["linkedin", "LinkedIn URL"],
            ["github", "GitHub URL"],
            ["twitter", "X / Twitter URL"],
            ["instagram", "Instagram URL"],
            ["facebook", "Facebook URL"],
            ["youtube", "YouTube URL"],
            ["gtmId", "Google Tag Manager ID (e.g. GTM-XXXXXXX)"],
          ].map(([name, label]) => (
            <div key={name}>
              <label className="block text-xs font-semibold uppercase tracking-wider text-on-surface-variant mb-1">
                {label}
              </label>
              <input
                type="text"
                name={name}
                defaultValue={initialSettings?.[name] || ""}
                className="w-full px-3.5 py-2.5 rounded-xl bg-surface-container border border-outline/20 text-sm text-on-surface"
              />
            </div>
          ))}

          <div className="pt-2 rounded-2xl bg-surface-container/60 border border-outline/15 p-4">
            <ToggleSwitch
              name="browserUpdateEnabled"
              checked={browserUpdateEnabled}
              onChange={setBrowserUpdateEnabled}
              label="Browser-Update.org Banner"
              description="Notify visitors on outdated browsers with a non-intrusive upgrade prompt."
            />
          </div>
        </div>
      </div>
    </form>
  );
}
