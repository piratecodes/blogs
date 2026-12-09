"use client";

import { useState, useEffect } from "react";
import { History, RotateCcw, Loader2, Eye } from "lucide-react";
import { getBlogRevisions, restoreBlogRevision } from "@/actions/blogs";
import toast from "react-hot-toast";

function stripHtmlPreview(html = "") {
  return String(html || "")
    .replace(/<[^>]+>/g, " ")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, 220);
}

function formatIstDateTime(dt) {
  try {
    return new Intl.DateTimeFormat("en-IN", {
      timeZone: "Asia/Kolkata",
      dateStyle: "medium",
      timeStyle: "short",
      hour12: true,
    }).format(new Date(dt));
  } catch {
    return "";
  }
}

export default function BlogRevisionsTab({ postId, onRestored }) {
  const [revisions, setRevisions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [restoringId, setRestoringId] = useState(null);
  const [expandedId, setExpandedId] = useState(null);

  useEffect(() => {
    let active = true;
    if (!postId) {
      setRevisions([]);
      setLoading(false);
      return;
    }
    setLoading(true);
    getBlogRevisions(postId).then((res) => {
      if (!active) return;
      setRevisions(res.revisions || []);
      setLoading(false);
    });
    return () => {
      active = false;
    };
  }, [postId]);

  const handleRestore = async (revId) => {
    if (
      !window.confirm(
        "Restore this revision? Your current version will be snapshotted first so you can undo."
      )
    ) {
      return;
    }
    setRestoringId(revId);
    try {
      const res = await restoreBlogRevision(revId);
      if (res.success && res.blog) {
        toast.success("Revision restored!");
        onRestored?.(res.blog);
      } else {
        toast.error(res.error || "Failed to restore revision");
      }
    } finally {
      setRestoringId(null);
    }
  };

  if (loading) {
    return (
      <div className="p-10 text-center text-xs text-on-surface-variant flex flex-col items-center gap-2">
        <Loader2 className="w-5 h-5 animate-spin text-primary" />
        Loading revision history...
      </div>
    );
  }

  if (revisions.length === 0) {
    return (
      <div className="p-10 text-center rounded-2xl border border-dashed border-outline/25 text-xs text-on-surface-variant space-y-2">
        <History className="w-7 h-7 mx-auto opacity-50" />
        <p className="font-semibold text-on-surface">No revisions recorded yet</p>
        <p>
          Every time you update title, excerpt, or article content, an automatic restore snapshot is stored here.
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between text-xs text-on-surface-variant">
        <span>Showing up to 20 recent snapshots (newest first)</span>
        <span className="font-mono">{revisions.length} revision(s)</span>
      </div>

      {revisions.map((rev) => {
        const preview = stripHtmlPreview(rev.content);
        const expanded = expandedId === rev.id;
        return (
          <div
            key={rev.id}
            className="p-4 rounded-2xl bg-surface-container-lowest border border-outline/15 space-y-2"
          >
            <div className="flex flex-wrap items-start justify-between gap-2">
              <div className="min-w-0">
                <p className="text-xs font-bold text-on-surface truncate">
                  {rev.title}
                </p>
                <p className="text-[11px] font-mono text-on-surface-variant">
                  {formatIstDateTime(rev.createdAt)} IST ·{" "}
                  {rev.savedByName || "Admin"} ·{" "}
                  {rev.revisionNote || "Saved edit"}
                </p>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={() => setExpandedId(expanded ? null : rev.id)}
                  className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-surface-container text-[11px] font-semibold text-on-surface hover:text-primary cursor-pointer"
                >
                  <Eye className="w-3 h-3" />
                  {expanded ? "Hide" : "Inspect"}
                </button>
                <button
                  type="button"
                  disabled={restoringId === rev.id}
                  onClick={() => handleRestore(rev.id)}
                  className="inline-flex items-center gap-1 px-3 py-1 rounded-lg bg-primary/15 text-primary hover:bg-primary hover:text-on-primary text-[11px] font-bold transition-colors cursor-pointer disabled:opacity-50"
                >
                  {restoringId === rev.id ? (
                    <Loader2 className="w-3 h-3 animate-spin" />
                  ) : (
                    <RotateCcw className="w-3 h-3" />
                  )}
                  Restore
                </button>
              </div>
            </div>

            {expanded && (
              <div className="p-3 rounded-xl bg-surface-container/60 border border-outline/10 text-xs space-y-1.5 text-on-surface-variant">
                {rev.excerpt && (
                  <p>
                    <strong className="text-on-surface">Excerpt:</strong>{" "}
                    {rev.excerpt}
                  </p>
                )}
                <p>
                  <strong className="text-on-surface">Content Snippet:</strong>{" "}
                  {preview || "(empty)"}
                  {preview.length >= 220 ? "..." : ""}
                </p>
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
}
