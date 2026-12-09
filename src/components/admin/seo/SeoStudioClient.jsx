"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import {
  Globe,
  Rss,
  Code2,
  Bot,
  UserSquare2,
  Save,
  RefreshCw,
  Plus,
  Trash2,
  Loader2,
  ExternalLink,
  Hash,
  ArrowRightLeft,
  AlertOctagon,
  Download,
  Upload,
  Database,
} from "lucide-react";
import DeskPageHero from "@/components/admin/layout/DeskPageHero";
import CroppedImageUploader from "@/components/admin/shared/CroppedImageUploader";
import StyledSelect from "@/components/shared/StyledSelect";
import ToggleSwitch from "@/components/shared/ToggleSwitch";
import { updateSeoSettings, compileLlmsFromDatabase } from "@/actions/seo";
import { upsertNamecard, deleteNamecard } from "@/actions/namecards";
import {
  commitAndFlushPendingUploads,
  flushPendingUploads,
} from "@/lib/client-media";
import {
  upsertRedirectRule,
  toggleRedirectRule,
  deleteRedirectRule,
  clearNotFoundLog,
  clearAllNotFoundLogs,
} from "@/actions/redirects";
import { exportCmsBackup, importCmsBackup } from "@/actions/backup";
import { hasPermission, PERMISSIONS } from "@/lib/rbac";
import toast from "react-hot-toast";

const SOCIAL_PLATFORMS = [
  "linkedin",
  "github",
  "twitter",
  "instagram",
  "youtube",
  "website",
];

function quickClientStats(str = "") {
  const s = String(str || "");
  return {
    chars: s.length,
    words: s.trim() ? s.trim().split(/\s+/).length : 0,
    lines: s ? s.split(/\r?\n/).length : 0,
  };
}

export default function SeoStudioClient({
  initialSeo,
  initialNamecards,
  initialRedirects = [],
  initialNotFoundLogs = [],
  userRole = "SUPER_ADMIN",
}) {
  const canBackup = hasPermission(userRole, PERMISSIONS.BACKUP_MANAGE);
  const router = useRouter();
  const [activeTab, setActiveTab] = useState("rss");
  const [seo, setSeo] = useState({
    rssEnabled: initialSeo?.rssEnabled ?? true,
    rssTitle: initialSeo?.rssTitle || "ServiceBlog | RSS Feed",
    rssDescription: initialSeo?.rssDescription || "",
    rssItemLimit: initialSeo?.rssItemLimit || 50,
    globalJsonLd: initialSeo?.globalJsonLd || "",
    llmsTxtEnabled: initialSeo?.llmsTxtEnabled ?? true,
    llmsTxt: initialSeo?.llmsTxt || "",
    llmsTxtMd5: initialSeo?.llmsTxtMd5 || "",
    llmsFullTxtEnabled: initialSeo?.llmsFullTxtEnabled ?? true,
    llmsFullTxt: initialSeo?.llmsFullTxt || "",
    llmsFullTxtMd5: initialSeo?.llmsFullTxtMd5 || "",
    robotsCustomRules: initialSeo?.robotsCustomRules || "",
  });

  const [namecards, setNamecards] = useState(initialNamecards || []);
  const [redirects, setRedirects] = useState(initialRedirects || []);
  const [notFoundLogs, setNotFoundLogs] = useState(initialNotFoundLogs || []);
  const [editingCard, setEditingCard] = useState(null);
  const [editingRedirect, setEditingRedirect] = useState(null);
  const [savingSeo, setSavingSeo] = useState(false);
  const [compiling, setCompiling] = useState(false);
  const [savingCard, setSavingCard] = useState(false);
  const [savingRedirect, setSavingRedirect] = useState(false);
  const [exportingBackup, setExportingBackup] = useState(false);
  const [importingBackup, setImportingBackup] = useState(false);

  useEffect(() => {
    setNamecards(initialNamecards || []);
  }, [initialNamecards]);

  useEffect(() => {
    setRedirects(initialRedirects || []);
  }, [initialRedirects]);

  useEffect(() => {
    setNotFoundLogs(initialNotFoundLogs || []);
  }, [initialNotFoundLogs]);

  useEffect(() => {
    return () => {
      flushPendingUploads({ background: true });
    };
  }, []);

  const handleSaveSeo = async () => {
    setSavingSeo(true);
    try {
      const res = await updateSeoSettings(seo);
      if (res.success) {
        setSeo((prev) => ({
          ...prev,
          llmsTxtMd5: res.seo.llmsTxtMd5,
          llmsFullTxtMd5: res.seo.llmsFullTxtMd5,
        }));
        toast.success("Technical SEO & MD5 hashes saved!");
      } else {
        toast.error(res.error || "Failed to save SEO");
      }
    } catch {
      toast.error("Failed to save SEO");
    } finally {
      setSavingSeo(false);
    }
  };

  const handleCompileLlms = async () => {
    setCompiling(true);
    try {
      const res = await compileLlmsFromDatabase();
      if (res.success) {
        setSeo((prev) => ({
          ...prev,
          llmsTxt: res.llmsTxt,
          llmsTxtMd5: res.llmsTxtMd5,
          llmsFullTxt: res.llmsFullTxt,
          llmsFullTxtMd5: res.llmsFullTxtMd5,
        }));
        toast.success("Compiled live DB content & MD5 checksums! Click Save to persist.");
      } else {
        toast.error(res.error || "Compilation failed");
      }
    } catch {
      toast.error("Compilation failed");
    } finally {
      setCompiling(false);
    }
  };

  const handleSaveNamecard = async (e) => {
    e.preventDefault();
    if (!editingCard) return;
    setSavingCard(true);
    try {
      const res = await upsertNamecard(editingCard);
      if (res.success) {
        commitAndFlushPendingUploads(editingCard);
        setNamecards((prev) => {
          const exists = prev.some((n) => n.id === res.namecard.id);
          return exists
            ? prev.map((n) =>
                n.id === res.namecard.id
                  ? { ...res.namecard, _count: n._count }
                  : n
              )
            : [{ ...res.namecard, _count: { posts: 0 } }, ...prev];
        });
        setEditingCard(null);
        toast.success("Namecard saved!");
      } else {
        toast.error(res.error || "Failed to save namecard");
      }
    } catch {
      toast.error("Failed to save namecard");
    } finally {
      setSavingCard(false);
    }
  };

  const handleDeleteNamecard = async (id) => {
    if (!window.confirm("Delete this Namecard?")) return;
    const res = await deleteNamecard(id);
    if (res.success) {
      setNamecards((prev) => prev.filter((n) => n.id !== id));
      toast.success("Namecard deleted");
    }
  };

  const handleSaveRedirect = async (e) => {
    e.preventDefault();
    if (!editingRedirect) return;
    setSavingRedirect(true);
    try {
      const res = await upsertRedirectRule(editingRedirect);
      if (res.success) {
        setRedirects((prev) => {
          const exists = prev.some((r) => r.id === res.rule.id);
          return exists
            ? prev.map((r) => (r.id === res.rule.id ? res.rule : r))
            : [res.rule, ...prev];
        });
        setNotFoundLogs((prev) =>
          prev.filter((log) => log.path !== res.rule.sourcePath)
        );
        setEditingRedirect(null);
        toast.success("Redirect rule saved!");
      } else {
        toast.error(res.error || "Failed to save redirect");
      }
    } catch {
      toast.error("Failed to save redirect");
    } finally {
      setSavingRedirect(false);
    }
  };

  const handleToggleRedirect = async (rule) => {
    const res = await toggleRedirectRule(rule.id, !rule.isActive);
    if (res.success) {
      setRedirects((prev) =>
        prev.map((r) => (r.id === rule.id ? res.rule : r))
      );
      toast.success(res.rule.isActive ? "Redirect enabled" : "Redirect paused");
    }
  };

  const handleDeleteRedirect = async (id) => {
    if (!window.confirm("Delete this redirect rule?")) return;
    const res = await deleteRedirectRule(id);
    if (res.success) {
      setRedirects((prev) => prev.filter((r) => r.id !== id));
      toast.success("Redirect deleted");
    }
  };

  const handleDismissNotFound = async (id) => {
    const res = await clearNotFoundLog(id);
    if (res.success) {
      setNotFoundLogs((prev) => prev.filter((l) => l.id !== id));
      toast.success("404 log entry dismissed");
    }
  };

  const handleClearAllNotFound = async () => {
    if (!window.confirm("Clear all logged 404 URLs?")) return;
    const res = await clearAllNotFoundLogs();
    if (res.success) {
      setNotFoundLogs([]);
      toast.success("Cleared 404 monitor log");
    }
  };

  const handleExportBackup = async () => {
    setExportingBackup(true);
    try {
      const res = await exportCmsBackup();
      if (res.success && res.json) {
        const blob = new Blob([res.json], { type: "application/json" });
        const url = URL.createObjectURL(blob);
        const a = document.createElement("a");
        a.href = url;
        a.download = res.filename || "cms-backup.json";
        document.body.appendChild(a);
        a.click();
        a.remove();
        URL.revokeObjectURL(url);
        toast.success(
          `Downloaded backup (${res.counts.posts} blogs, ${res.counts.services} services, ${res.counts.pages} pages)`
        );
      } else {
        toast.error(res.error || "Export failed");
      }
    } finally {
      setExportingBackup(false);
    }
  };

  const handleImportBackup = async (file) => {
    if (!file) return;
    if (
      !window.confirm(
        `Restore content from "${file.name}"? Matching slugs and page keys will be updated.`
      )
    ) {
      return;
    }
    setImportingBackup(true);
    try {
      const rawJson = await file.text();
      const res = await importCmsBackup(rawJson);
      if (res.success) {
        toast.success(
          `Restored ${res.restoredCounts.pages} pages, ${res.restoredCounts.posts} posts, ${res.restoredCounts.services} services`
        );
        router.refresh();
      } else {
        toast.error(res.error || "Import failed");
      }
    } catch {
      toast.error("Invalid backup file");
    } finally {
      setImportingBackup(false);
    }
  };

  const llmsStats = quickClientStats(seo.llmsTxt);
  const llmsFullStats = quickClientStats(seo.llmsFullTxt);

  return (
    <div className="space-y-8 pb-12">
      <DeskPageHero
        title="Technical SEO & Namecards Studio"
        description="Manage RSS syndication toggle, Global JSON-LD schema, MD5-verified llms.txt & llms-full.txt, and reusable Author/Entity Namecards."
        iconNode={<Globe className="w-6 h-6 text-primary" />}
        actions={
          activeTab !== "namecards" &&
          activeTab !== "redirects" &&
          activeTab !== "backup" && (
            <button
              type="button"
              onClick={handleSaveSeo}
              disabled={savingSeo}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-primary text-on-primary text-xs font-display font-bold uppercase tracking-wider"
            >
              {savingSeo ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : (
                <Save className="w-4 h-4" />
              )}
              Save Technical SEO
            </button>
          )
        }
      />

      {/* Tabs */}
      <div className="flex flex-wrap gap-2">
        {[
          { id: "rss", label: "RSS Feed Toggle", icon: Rss },
          { id: "schema", label: "Global JSON-LD", icon: Code2 },
          { id: "llms", label: "LLMs.txt & MD5 Space", icon: Bot },
          { id: "redirects", label: `301 Redirects (${redirects.length})`, icon: ArrowRightLeft },
          { id: "namecards", label: `Namecards (${namecards.length})`, icon: UserSquare2 },
          ...(canBackup ? [{ id: "backup", label: "CMS Backup", icon: Database }] : []),
        ].map((t) => {
          const Icon = t.icon;
          return (
            <button
              key={t.id}
              type="button"
              onClick={() => setActiveTab(t.id)}
              className={`inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs font-display font-bold uppercase tracking-wider transition-all ${
                activeTab === t.id
                  ? "bg-primary text-on-primary shadow-md"
                  : "bg-surface-container border border-outline/15 text-on-surface-variant hover:text-on-surface"
              }`}
            >
              <Icon className="w-4 h-4" />
              {t.label}
            </button>
          );
        })}
      </div>

      {/* Tab 1: RSS */}
      {activeTab === "rss" && (
        <div className="rounded-3xl bg-surface-container-lowest/75 border border-outline/15 p-6 space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-4 pb-4 border-b border-outline/10">
            <div>
              <h2 className="font-display text-base font-bold text-on-surface">
                RSS 2.0 & mRSS Syndication Feed (/rss.xml)
              </h2>
              <p className="text-xs text-on-surface-variant">
                Toggle whether RSS feed generation and auto-discovery tags are active on this site.
              </p>
            </div>
            <div className="flex items-center gap-3">
              <a
                href="/rss.xml"
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-1 text-xs font-semibold text-primary hover:underline"
              >
                <ExternalLink className="w-3.5 h-3.5" />
                Open /rss.xml
              </a>
              <ToggleSwitch
                checked={seo.rssEnabled}
                onChange={(val) => setSeo({ ...seo, rssEnabled: val })}
              />
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-on-surface-variant mb-1">
                Channel Title
              </label>
              <input
                type="text"
                value={seo.rssTitle}
                onChange={(e) => setSeo({ ...seo, rssTitle: e.target.value })}
                className="w-full px-3.5 py-2.5 rounded-xl bg-surface-container border border-outline/20 text-sm text-on-surface"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-on-surface-variant mb-1">
                Max Items in Feed
              </label>
              <input
                type="number"
                min={5}
                max={200}
                value={seo.rssItemLimit}
                onChange={(e) =>
                  setSeo({ ...seo, rssItemLimit: Number(e.target.value) })
                }
                className="w-full px-3.5 py-2.5 rounded-xl bg-surface-container border border-outline/20 text-sm text-on-surface"
              />
            </div>
            <div className="md:col-span-2">
              <label className="block text-xs font-semibold text-on-surface-variant mb-1">
                Channel Description
              </label>
              <textarea
                rows={3}
                value={seo.rssDescription}
                onChange={(e) =>
                  setSeo({ ...seo, rssDescription: e.target.value })
                }
                className="w-full px-3.5 py-2.5 rounded-xl bg-surface-container border border-outline/20 text-sm text-on-surface"
              />
            </div>
          </div>
        </div>
      )}

      {/* Tab 2: Global JSON-LD */}
      {activeTab === "schema" && (
        <div className="rounded-3xl bg-surface-container-lowest/75 border border-outline/15 p-6 space-y-4">
          <div>
            <h2 className="font-display text-base font-bold text-on-surface">
              Global JSON-LD Schema Override
            </h2>
            <p className="text-xs text-on-surface-variant mt-1">
              Leave blank to auto-generate Organization + WebSite JSON-LD from Brand & Company settings, or provide a custom JSON-LD block.
            </p>
          </div>
          <textarea
            rows={14}
            placeholder='{ "@context": "https://schema.org", "@graph": [...] }'
            value={seo.globalJsonLd}
            onChange={(e) => setSeo({ ...seo, globalJsonLd: e.target.value })}
            className="w-full px-4 py-3 rounded-2xl bg-surface-container border border-outline/20 font-mono text-xs text-on-surface"
          />
          <div>
            <label className="block text-xs font-semibold text-on-surface-variant mb-1">
              Custom robots.txt Additional Disallow Paths (one per line)
            </label>
            <textarea
              rows={3}
              placeholder="/private/"
              value={seo.robotsCustomRules}
              onChange={(e) =>
                setSeo({ ...seo, robotsCustomRules: e.target.value })
              }
              className="w-full px-4 py-2.5 rounded-2xl bg-surface-container border border-outline/20 font-mono text-xs text-on-surface"
            />
          </div>
        </div>
      )}

      {/* Tab 3: LLMs.txt & MD5 Content Space */}
      {activeTab === "llms" && (
        <div className="space-y-6">
          <div className="rounded-2xl bg-surface-container-lowest/75 border border-outline/15 p-5 flex flex-wrap items-center justify-between gap-4">
            <div>
              <h2 className="font-display text-base font-bold text-on-surface">
                LLMs.txt & LLMs-full.txt MD5 Content Space
              </h2>
              <p className="text-xs text-on-surface-variant">
                Served as UTF-8 Markdown with <code className="text-primary">Content-MD5</code> &amp; <code className="text-primary">ETag</code> headers for AI crawlers.
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-3">
              <a
                href="/llms.txt"
                target="_blank"
                className="text-xs font-mono text-primary hover:underline"
              >
                /llms.txt ↗
              </a>
              <a
                href="/llms-full.txt"
                target="_blank"
                className="text-xs font-mono text-primary hover:underline"
              >
                /llms-full.txt ↗
              </a>
              <button
                type="button"
                onClick={handleCompileLlms}
                disabled={compiling}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-primary/15 text-primary text-xs font-bold hover:bg-primary hover:text-on-primary transition-colors"
              >
                <RefreshCw
                  className={`w-3.5 h-3.5 ${compiling ? "animate-spin" : ""}`}
                />
                Compile from Live DB
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <div className="rounded-3xl bg-surface-container-lowest/75 border border-outline/15 p-5 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2 pb-2 border-b border-outline/10">
                <div className="flex items-center gap-2">
                  <span className="font-display text-xs font-bold uppercase tracking-wider text-on-surface">
                    /llms.txt (Concise Index)
                  </span>
                  <span className="inline-flex items-center gap-1 text-[10px] font-mono bg-surface-container px-2.5 py-1 rounded-lg text-primary">
                    <Hash className="w-3 h-3" />
                    MD5: {seo.llmsTxtMd5 || "unsaved"}
                  </span>
                </div>
                <ToggleSwitch
                  checked={seo.llmsTxtEnabled}
                  onChange={(val) => setSeo({ ...seo, llmsTxtEnabled: val })}
                  label={seo.llmsTxtEnabled ? "Visible" : "Hidden (404)"}
                  size="sm"
                />
              </div>
              <textarea
                rows={16}
                value={seo.llmsTxt}
                onChange={(e) => setSeo({ ...seo, llmsTxt: e.target.value })}
                className="w-full p-3.5 rounded-2xl bg-surface-container border border-outline/20 font-mono text-xs text-on-surface"
              />
              <p className="text-[11px] font-mono text-on-surface-variant">
                {llmsStats.lines} lines · {llmsStats.words} words · {llmsStats.chars} chars
              </p>
            </div>

            <div className="rounded-3xl bg-surface-container-lowest/75 border border-outline/15 p-5 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2 pb-2 border-b border-outline/10">
                <div className="flex items-center gap-2">
                  <span className="font-display text-xs font-bold uppercase tracking-wider text-on-surface">
                    /llms-full.txt (Full Context Space)
                  </span>
                  <span className="inline-flex items-center gap-1 text-[10px] font-mono bg-surface-container px-2.5 py-1 rounded-lg text-primary">
                    <Hash className="w-3 h-3" />
                    MD5: {seo.llmsFullTxtMd5 || "unsaved"}
                  </span>
                </div>
                <ToggleSwitch
                  checked={seo.llmsFullTxtEnabled}
                  onChange={(val) => setSeo({ ...seo, llmsFullTxtEnabled: val })}
                  label={seo.llmsFullTxtEnabled ? "Visible" : "Hidden (404)"}
                  size="sm"
                />
              </div>
              <textarea
                rows={16}
                value={seo.llmsFullTxt}
                onChange={(e) => setSeo({ ...seo, llmsFullTxt: e.target.value })}
                className="w-full p-3.5 rounded-2xl bg-surface-container border border-outline/20 font-mono text-xs text-on-surface"
              />
              <p className="text-[11px] font-mono text-on-surface-variant">
                {llmsFullStats.lines} lines · {llmsFullStats.words} words ·{" "}
                {llmsFullStats.chars} chars
              </p>
            </div>
          </div>
        </div>
      )}

      {/* Tab 3.5: 301 / 302 Redirects Manager */}
      {activeTab === "redirects" && (
        <div className="space-y-6">
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl bg-surface-container-lowest/80 border border-outline/15 p-5">
            <div>
              <h2 className="font-display text-sm font-bold uppercase tracking-widest text-on-surface">
                URL Redirects Manager (301 / 302)
              </h2>
              <p className="text-xs text-on-surface-variant mt-0.5">
                Auto-created when published blog, category, or service slugs change. You can also add custom redirects anytime.
              </p>
            </div>
            <button
              type="button"
              onClick={() =>
                setEditingRedirect({
                  sourcePath: "/",
                  destinationUrl: "/",
                  statusCode: 301,
                  isActive: true,
                  note: "",
                })
              }
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-primary text-on-primary text-xs font-display font-bold uppercase tracking-wider cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              Add Redirect Rule
            </button>
          </div>

          {redirects.length === 0 ? (
            <div className="p-10 text-center rounded-3xl border border-dashed border-outline/25 bg-surface-container-lowest/40 space-y-1">
              <p className="text-sm font-bold text-on-surface">No redirects configured yet</p>
              <p className="text-xs text-on-surface-variant">
                Add a redirect manually or change a published slug to auto-generate a 301 rule.
              </p>
            </div>
          ) : (
            <div className="space-y-3">
              {redirects.map((rule) => (
                <div
                  key={rule.id}
                  className="p-4 rounded-2xl bg-surface-container-lowest/75 border border-outline/15 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
                >
                  <div className="min-w-0 space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span
                        className={`px-2 py-0.5 rounded text-[10px] font-mono font-bold ${
                          rule.statusCode === 302
                            ? "bg-amber-500/15 text-amber-400"
                            : "bg-emerald-500/15 text-emerald-400"
                        }`}
                      >
                        {rule.statusCode}
                      </span>
                      <span className="font-mono text-xs font-bold text-on-surface truncate">
                        {rule.sourcePath}
                      </span>
                      <span className="text-xs text-primary font-bold">→</span>
                      <span className="font-mono text-xs text-primary truncate">
                        {rule.destinationUrl}
                      </span>
                    </div>
                    <p className="text-[11px] text-on-surface-variant font-mono">
                      Hits: {rule.hitCount || 0}
                      {rule.note ? ` · ${rule.note}` : ""}
                    </p>
                  </div>

                  <div className="flex items-center gap-2 shrink-0">
                    <button
                      type="button"
                      onClick={() => handleToggleRedirect(rule)}
                      className={`px-3 py-1 rounded-lg text-[11px] font-bold cursor-pointer ${
                        rule.isActive
                          ? "bg-emerald-500/15 text-emerald-400"
                          : "bg-surface-container text-on-surface-variant"
                      }`}
                    >
                      {rule.isActive ? "Active" : "Paused"}
                    </button>
                    <button
                      type="button"
                      onClick={() => setEditingRedirect(rule)}
                      className="px-3 py-1 rounded-lg bg-surface-container-high text-xs font-semibold text-on-surface hover:text-primary"
                    >
                      Edit
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDeleteRedirect(rule.id)}
                      className="p-1.5 rounded-lg bg-error/15 text-error hover:bg-error hover:text-white"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}

          {/* Live 404 Monitor */}
          <div className="rounded-2xl bg-surface-container-lowest/80 border border-outline/15 p-5 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-outline/10 pb-3">
              <div>
                <h3 className="font-display text-sm font-bold uppercase tracking-widest text-on-surface flex items-center gap-2">
                  <AlertOctagon className="w-4 h-4 text-amber-400" />
                  Live 404 Monitor ({notFoundLogs.length})
                </h3>
                <p className="text-xs text-on-surface-variant mt-0.5">
                  Tracks unmatched visitor URLs (bot probes filtered out) so you can convert broken links into 301 redirects in one click.
                </p>
              </div>
              {notFoundLogs.length > 0 && (
                <button
                  type="button"
                  onClick={handleClearAllNotFound}
                  className="px-3.5 py-1.5 rounded-xl bg-error/15 text-error hover:bg-error hover:text-white text-xs font-bold transition-colors cursor-pointer"
                >
                  Clear All Logs
                </button>
              )}
            </div>

            {notFoundLogs.length === 0 ? (
              <p className="text-xs text-on-surface-variant py-6 text-center">
                No unmatched 404 paths recorded yet.
              </p>
            ) : (
              <div className="space-y-2.5">
                {notFoundLogs.map((log) => (
                  <div
                    key={log.id}
                    className="p-3.5 rounded-2xl bg-surface-container/50 border border-outline/15 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                  >
                    <div className="min-w-0 space-y-0.5">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="px-2 py-0.5 rounded bg-amber-500/15 text-amber-400 font-mono text-[10px] font-bold">
                          404 · {log.hitCount} hit{log.hitCount === 1 ? "" : "s"}
                        </span>
                        <span className="font-mono text-xs font-bold text-on-surface truncate">
                          {log.path}
                        </span>
                      </div>
                      {log.referrer && (
                        <p className="text-[11px] font-mono text-on-surface-variant truncate">
                          Referrer: {log.referrer}
                        </p>
                      )}
                    </div>

                    <div className="flex items-center gap-2 shrink-0">
                      <button
                        type="button"
                        onClick={() =>
                          setEditingRedirect({
                            sourcePath: log.path,
                            destinationUrl: "/",
                            statusCode: 301,
                            isActive: true,
                            note: "Created from 404 Monitor",
                          })
                        }
                        className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-primary/15 text-primary hover:bg-primary hover:text-on-primary text-xs font-bold transition-colors cursor-pointer"
                      >
                        <Plus className="w-3.5 h-3.5" />
                        Create 301 Redirect
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDismissNotFound(log.id)}
                        className="p-1.5 rounded-lg bg-error/15 text-error hover:bg-error hover:text-white cursor-pointer"
                        title="Dismiss log"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {/* Tab: WordPress-Style JSON Backup & Restore (Super Admin Only) */}
      {canBackup && activeTab === "backup" && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div className="rounded-3xl bg-surface-container-lowest/80 border border-outline/15 p-6 space-y-4">
            <div className="w-11 h-11 rounded-2xl bg-primary/15 text-primary flex items-center justify-center">
              <Download className="w-5 h-5" />
            </div>
            <div>
              <h2 className="font-display text-base font-bold text-on-surface">
                Export CMS Snapshot (.JSON)
              </h2>
              <p className="text-xs text-on-surface-variant mt-1 leading-relaxed">
                Downloads all Brand settings, Pages Studio layouts, Blog posts, Categories, Services, Namecards, SEO settings, and 301 Redirects cleanly. Passwords, sessions, and private lead PII are excluded for safety.
              </p>
            </div>
            <button
              type="button"
              disabled={exportingBackup}
              onClick={handleExportBackup}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-primary text-on-primary text-xs font-display font-bold uppercase tracking-wider cursor-pointer disabled:opacity-50"
            >
              {exportingBackup ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : (
                <Download className="w-4 h-4" />
              )}
              {exportingBackup ? "Generating Snapshot..." : "Download Backup JSON"}
            </button>
          </div>

          <div className="rounded-3xl bg-surface-container-lowest/80 border border-outline/15 p-6 space-y-4">
            <div className="w-11 h-11 rounded-2xl bg-amber-500/15 text-amber-400 flex items-center justify-center">
              <Upload className="w-5 h-5" />
            </div>
            <div>
              <h2 className="font-display text-base font-bold text-on-surface">
                Restore / Migrate from Backup JSON
              </h2>
              <p className="text-xs text-on-surface-variant mt-1 leading-relaxed">
                Safely upserts pages, categories, posts, services, redirects, and brand/SEO config by slug or key without wiping admin accounts or security rules.
              </p>
            </div>
            <label
              className={`inline-flex items-center gap-2 px-5 py-2.5 rounded-xl border border-outline/25 bg-surface-container text-xs font-display font-bold uppercase tracking-wider text-on-surface hover:border-primary hover:text-primary transition-colors cursor-pointer ${
                importingBackup ? "opacity-50 pointer-events-none" : ""
              }`}
            >
              {importingBackup ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : (
                <Upload className="w-4 h-4" />
              )}
              <span>
                {importingBackup ? "Importing Snapshot..." : "Select Backup .JSON File"}
              </span>
              <input
                type="file"
                accept="application/json,.json"
                onChange={(e) => {
                  const file = e.target.files?.[0];
                  if (file) handleImportBackup(file);
                  e.target.value = "";
                }}
                className="hidden"
              />
            </label>
          </div>
        </div>
      )}

      {/* Tab 4: Namecard Studio */}
      {activeTab === "namecards" && (
        <div className="space-y-6">
          <div className="flex justify-end">
            <button
              type="button"
              onClick={() =>
                setEditingCard({
                  name: "",
                  designation: "",
                  badgeText: "Author",
                  description: "",
                  imageUrl: "",
                  socialLinks: [{ platform: "linkedin", url: "", label: "LinkedIn" }],
                  isActive: true,
                })
              }
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-primary text-on-primary text-xs font-display font-bold uppercase tracking-wider"
            >
              <Plus className="w-4 h-4" />
              Create Namecard
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            {namecards.map((nc) => (
              <div
                key={nc.id}
                className="rounded-3xl bg-surface-container-lowest/75 border border-outline/15 p-5 flex gap-4 items-start"
              >
                {nc.imageUrl ? (
                  <img
                    src={nc.imageUrl}
                    alt={nc.name}
                    className="w-16 h-16 rounded-2xl object-cover shrink-0"
                  />
                ) : (
                  <div className="w-16 h-16 rounded-2xl bg-primary/15 text-primary flex items-center justify-center font-display font-bold text-lg shrink-0">
                    {nc.name.slice(0, 2).toUpperCase()}
                  </div>
                )}
                <div className="flex-1 min-w-0">
                  <div className="flex items-center justify-between gap-2">
                    <h3 className="font-display font-bold text-base text-on-surface truncate">
                      {nc.name}
                    </h3>
                    <span className="text-[10px] font-mono text-on-surface-variant">
                      {nc._count?.posts ?? 0} post(s)
                    </span>
                  </div>
                  <p className="text-xs text-primary font-semibold">
                    {nc.designation}
                  </p>
                  <p className="text-xs text-on-surface-variant line-clamp-2 mt-1">
                    {nc.description}
                  </p>
                  <div className="flex gap-2 mt-3">
                    <button
                      type="button"
                      onClick={() => setEditingCard(nc)}
                      className="px-3 py-1 rounded-lg bg-surface-container-high text-xs font-semibold text-on-surface hover:text-primary"
                    >
                      Edit
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDeleteNamecard(nc.id)}
                      className="p-1.5 rounded-lg bg-error/15 text-error"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Namecard Modal */}
      {editingCard && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 backdrop-blur-sm p-4">
          <form
            onSubmit={handleSaveNamecard}
            className="w-full max-w-xl rounded-3xl bg-surface-container border border-outline/20 p-6 space-y-4 shadow-2xl max-h-[90vh] overflow-y-auto"
          >
            <h3 className="font-display text-lg font-bold text-on-surface">
              {editingCard.id ? "Edit Namecard" : "Create Namecard"}
            </h3>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <input
                type="text"
                required
                placeholder="Full Name"
                value={editingCard.name || ""}
                onChange={(e) =>
                  setEditingCard({ ...editingCard, name: e.target.value })
                }
                className="px-3.5 py-2.5 rounded-xl bg-surface-container-lowest border border-outline/20 text-sm text-on-surface"
              />
              <input
                type="text"
                placeholder="Designation / Role"
                value={editingCard.designation || ""}
                onChange={(e) =>
                  setEditingCard({
                    ...editingCard,
                    designation: e.target.value,
                  })
                }
                className="px-3.5 py-2.5 rounded-xl bg-surface-container-lowest border border-outline/20 text-sm text-on-surface"
              />
            </div>

            <input
              type="text"
              placeholder="Badge Text (e.g. Author)"
              value={editingCard.badgeText || ""}
              onChange={(e) =>
                setEditingCard({ ...editingCard, badgeText: e.target.value })
              }
              className="w-full px-3.5 py-2 rounded-xl bg-surface-container-lowest border border-outline/20 text-xs text-on-surface"
            />

            <div className="p-3 rounded-2xl bg-surface-container-lowest border border-outline/15">
              <CroppedImageUploader
                value={editingCard.imageUrl || ""}
                onChange={(url) =>
                  setEditingCard({ ...editingCard, imageUrl: url })
                }
                folder="namecards"
                label="Namecard Avatar / Portrait"
                hint="1:1 square or 3:4 portrait — Drag & Drop or Click to Crop"
                defaultAspect={1}
              />
            </div>

            <textarea
              rows={3}
              placeholder="Bio / Description..."
              value={editingCard.description || ""}
              onChange={(e) =>
                setEditingCard({ ...editingCard, description: e.target.value })
              }
              className="w-full px-3.5 py-2.5 rounded-xl bg-surface-container-lowest border border-outline/20 text-xs text-on-surface"
            />

            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-on-surface">
                  Social Icons & Links
                </span>
                <button
                  type="button"
                  onClick={() =>
                    setEditingCard({
                      ...editingCard,
                      socialLinks: [
                        ...(editingCard.socialLinks || []),
                        { platform: "github", url: "", label: "GitHub" },
                      ],
                    })
                  }
                  className="text-xs font-bold text-primary hover:underline"
                >
                  + Add Social Link
                </button>
              </div>
              {(editingCard.socialLinks || []).map((sl, idx) => (
                <div key={idx} className="flex gap-2 items-center">
                  <div className="w-32 shrink-0">
                    <StyledSelect
                      value={sl.platform}
                      onChange={(val) => {
                        const next = [...editingCard.socialLinks];
                        next[idx] = { ...next[idx], platform: val };
                        setEditingCard({ ...editingCard, socialLinks: next });
                      }}
                      options={SOCIAL_PLATFORMS}
                    />
                  </div>
                  <input
                    type="url"
                    placeholder="https://..."
                    value={sl.url || ""}
                    onChange={(e) => {
                      const next = [...editingCard.socialLinks];
                      next[idx] = { ...next[idx], url: e.target.value };
                      setEditingCard({ ...editingCard, socialLinks: next });
                    }}
                    className="flex-1 px-3 py-2 rounded-xl bg-surface-container-lowest border border-outline/20 text-xs text-on-surface"
                  />
                  <button
                    type="button"
                    onClick={() =>
                      setEditingCard({
                        ...editingCard,
                        socialLinks: editingCard.socialLinks.filter(
                          (_, i) => i !== idx
                        ),
                      })
                    }
                    className="p-2 rounded-xl bg-error/15 text-error"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              ))}
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => {
                  flushPendingUploads();
                  setEditingCard(null);
                }}
                className="px-4 py-2 rounded-xl bg-surface-container-high text-xs font-semibold text-on-surface"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={savingCard}
                className="px-5 py-2 rounded-xl bg-primary text-on-primary text-xs font-bold"
              >
                {savingCard ? "Saving..." : "Save Namecard"}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Redirect Modal */}
      {editingRedirect && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 backdrop-blur-sm p-4">
          <form
            onSubmit={handleSaveRedirect}
            className="w-full max-w-lg rounded-3xl bg-surface-container border border-outline/20 p-6 space-y-4 shadow-2xl"
          >
            <h3 className="font-display text-lg font-bold text-on-surface">
              {editingRedirect.id ? "Edit Redirect Rule" : "New Redirect Rule"}
            </h3>

            <div>
              <label className="block text-xs font-semibold text-on-surface-variant mb-1">
                Old Source Path (starts with /)
              </label>
              <input
                type="text"
                required
                placeholder="/old-blog-url"
                value={editingRedirect.sourcePath || ""}
                onChange={(e) =>
                  setEditingRedirect({
                    ...editingRedirect,
                    sourcePath: e.target.value,
                  })
                }
                className="w-full px-3.5 py-2.5 rounded-xl bg-surface-container-lowest border border-outline/20 text-sm font-mono text-on-surface"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-on-surface-variant mb-1">
                Destination Path or Full URL
              </label>
              <input
                type="text"
                required
                placeholder="/blog/category/new-slug"
                value={editingRedirect.destinationUrl || ""}
                onChange={(e) =>
                  setEditingRedirect({
                    ...editingRedirect,
                    destinationUrl: e.target.value,
                  })
                }
                className="w-full px-3.5 py-2.5 rounded-xl bg-surface-container-lowest border border-outline/20 text-sm font-mono text-on-surface"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold text-on-surface-variant mb-1">
                  HTTP Status
                </label>
                <StyledSelect
                  value={String(editingRedirect.statusCode || 301)}
                  onChange={(val) =>
                    setEditingRedirect({
                      ...editingRedirect,
                      statusCode: Number(val),
                    })
                  }
                  options={[
                    { value: "301", label: "301 (Permanent)" },
                    { value: "302", label: "302 (Temporary)" },
                  ]}
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-on-surface-variant mb-1">
                  Note (optional)
                </label>
                <input
                  type="text"
                  placeholder="Campaign or reason"
                  value={editingRedirect.note || ""}
                  onChange={(e) =>
                    setEditingRedirect({
                      ...editingRedirect,
                      note: e.target.value,
                    })
                  }
                  className="w-full px-3.5 py-2 rounded-xl bg-surface-container-lowest border border-outline/20 text-xs text-on-surface"
                />
              </div>
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setEditingRedirect(null)}
                className="px-4 py-2 rounded-xl bg-surface-container-high text-xs font-semibold text-on-surface"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={savingRedirect}
                className="px-5 py-2 rounded-xl bg-primary text-on-primary text-xs font-bold"
              >
                {savingRedirect ? "Saving..." : "Save Redirect"}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
