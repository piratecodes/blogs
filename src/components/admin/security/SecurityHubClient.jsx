"use client";

import { useState, useMemo } from "react";
import {
  ShieldCheck,
  Ban,
  Unlock,
  RefreshCw,
  Trash2,
  Plus,
  ShieldAlert,
  Gauge,
  Activity,
  Lock,
} from "lucide-react";
import DeskPageHero from "@/components/admin/layout/DeskPageHero";
import {
  unbanIpAction,
  manualBanIpAction,
  quickBanIpAction,
  flushAllBansAction,
  purgeSecurityLogsAction,
  refreshSecurityDataAction,
} from "@/actions/security";
import { format } from "date-fns";
import toast from "react-hot-toast";

export default function SecurityHubClient({
  initialStats,
  initialBans,
  initialLogs,
}) {
  const [stats, setStats] = useState(initialStats);
  const [bans, setBans] = useState(initialBans || []);
  const [logs, setLogs] = useState(initialLogs || []);
  const [tab, setTab] = useState("bans");
  const [logFilter, setLogFilter] = useState("ALL");
  const [showBanModal, setShowBanModal] = useState(false);
  const [syncing, setSyncing] = useState(false);

  const handleRefresh = async () => {
    setSyncing(true);
    try {
      const res = await refreshSecurityDataAction();
      if (res.success) {
        if (res.stats) setStats(res.stats);
        setBans(res.bans || []);
        setLogs(res.logs || []);
        toast.success("Firewall telemetry refreshed");
      } else {
        toast.error(res.error || "Failed to refresh telemetry");
      }
    } finally {
      setSyncing(false);
    }
  };

  const handleManualBan = async (e) => {
    e.preventDefault();
    const fd = new FormData(e.currentTarget);
    const res = await manualBanIpAction(fd);
    if (res.success) {
      toast.success(res.message);
      setShowBanModal(false);
      handleRefresh();
    } else {
      toast.error(res.error);
    }
  };

  const filteredLogs = useMemo(() => {
    if (logFilter === "ALL") return logs;
    if (logFilter === "HONEYPOT") {
      return logs.filter((l) => l.type?.includes("HONEYPOT"));
    }
    return logs.filter((l) => l.type === logFilter);
  }, [logs, logFilter]);

  const rateLimiter = stats?.rateLimiter || {};
  const perimeterConfig = stats?.perimeterConfig || {};
  const profiles = stats?.profiles || [];
  const recent429 = rateLimiter?.recentEvents || [];
  const total429Displayed =
    (rateLimiter?.totalBlocked ?? 0) > 0
      ? rateLimiter.totalBlocked
      : stats?.recentRateLimitHits ?? 0;

  return (
    <div className="space-y-8 pb-12">
      <DeskPageHero
        title="Honeypot Firewall & Perimeter"
        description="2-strike automated exploit traps, Token Bucket rate limiting, brute-force IP quarantine, and production telemetry."
        iconNode={<ShieldCheck className="w-6 h-6 text-primary" />}
        actions={
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={handleRefresh}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-surface-container border border-outline/20 text-xs font-bold text-on-surface"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${syncing ? "animate-spin" : ""}`} />
              Refresh
            </button>
            <button
              type="button"
              onClick={() => setShowBanModal(true)}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-primary text-on-primary text-xs font-bold"
            >
              <Plus className="w-3.5 h-3.5" />
              Ban IP
            </button>
          </div>
        }
      />

      {/* Top KPI Row */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
        {[
          ["Perimeter Status", stats?.status || "Nominal"],
          ["Active IP Bans", stats?.activeBans ?? 0],
          ["Rate Limits (429)", total429Displayed],
          ["Failed Logins (24h)", stats?.recentFailures ?? 0],
          ["Honeypot Hits", stats?.honeypotHits ?? 0],
        ].map(([label, val]) => (
          <div
            key={label}
            className="p-5 rounded-3xl bg-surface-container-lowest/75 border border-outline/15"
          >
            <p className="text-[11px] font-mono uppercase text-on-surface-variant">
              {label}
            </p>
            <p className="font-display text-2xl font-extrabold text-on-surface mt-1">
              {val}
            </p>
          </div>
        ))}
      </div>

      {/* Production Perimeter & Token Bucket Diagnostics */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <div className="p-5 rounded-3xl bg-surface-container-lowest/75 border border-outline/15 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="font-display text-sm font-bold uppercase tracking-wider text-on-surface flex items-center gap-2">
              <Lock className="w-4 h-4 text-primary" />
              Production Security Posture
            </h2>
            <span className="text-[11px] font-mono text-on-surface-variant">
              Cached Bans: {perimeterConfig.ipBanCacheSize ?? 0} · Watchlist:{" "}
              {perimeterConfig.honeypotWatchlistSize ?? 0}
            </span>
          </div>

          <div className="grid grid-cols-2 gap-3 text-xs">
            <div className="p-3 rounded-2xl bg-surface-container/60 border border-outline/10 flex items-center justify-between">
              <span className="text-on-surface-variant">JWT_SECRET</span>
              <span
                className={`px-2 py-0.5 rounded font-mono text-[10px] font-bold ${
                  perimeterConfig.jwtSecretConfigured
                    ? "bg-emerald-500/15 text-emerald-400"
                    : "bg-amber-500/15 text-amber-400"
                }`}
              >
                {perimeterConfig.jwtSecretConfigured ? "SET" : "DEV FALLBACK"}
              </span>
            </div>

            <div className="p-3 rounded-2xl bg-surface-container/60 border border-outline/10 flex items-center justify-between">
              <span className="text-on-surface-variant">CRON_SECRET</span>
              <span
                className={`px-2 py-0.5 rounded font-mono text-[10px] font-bold ${
                  perimeterConfig.cronSecretConfigured
                    ? "bg-emerald-500/15 text-emerald-400"
                    : "bg-amber-500/15 text-amber-400"
                }`}
              >
                {perimeterConfig.cronSecretConfigured ? "SET" : "UNSET"}
              </span>
            </div>

            <div className="p-3 rounded-2xl bg-surface-container/60 border border-outline/10 flex items-center justify-between">
              <span className="text-on-surface-variant">IP Header Trust</span>
              <span className="font-mono text-[11px] font-semibold text-on-surface">
                {perimeterConfig.trustCloudflareHeader
                  ? "Cloudflare + Nginx"
                  : "Nginx X-Real-IP"}
              </span>
            </div>

            <div className="p-3 rounded-2xl bg-surface-container/60 border border-outline/10 flex items-center justify-between gap-2">
              <span className="text-on-surface-variant">IP Slots (RAM)</span>
              <span className="font-mono text-[11px] font-semibold text-on-surface">
                {rateLimiter.activeBuckets ?? 0} /{" "}
                {(rateLimiter.maxBuckets ?? 20000).toLocaleString()}
              </span>
            </div>
          </div>

          <div className="p-3 rounded-2xl bg-surface-container/40 border border-outline/10 space-y-1.5 text-[11px]">
            <p className="font-display font-bold uppercase tracking-wider text-on-surface">
              Auto-Ban Brute-Force Escalation Policy
            </p>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-4 gap-y-1 text-on-surface-variant font-mono">
              <span>• Login Soft Ban: 5 fails / 15m → 15m</span>
              <span>• Login Hard Ban: 10 fails / 15m → 24h</span>
              <span>• Honeypot Traps: 2 hits / 5m → 24h</span>
              <span>• Flood Abuse: 5× 429 hits / 5m → 1h</span>
            </div>
          </div>

          <p className="text-[11px] text-on-surface-variant leading-relaxed">
            Auto-cleanup runs on each scheduler cron tick (removes expired IP bans &amp; audit logs &gt;30d). RAM limit tracks up to 20,000 distinct active IPs; whitelisted IPs:{" "}
            <strong className="text-on-surface font-mono">
              {perimeterConfig.whitelistedIpCount ?? 0}
            </strong>
            .
          </p>
        </div>

        <div className="p-5 rounded-3xl bg-surface-container-lowest/75 border border-outline/15 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="font-display text-sm font-bold uppercase tracking-wider text-on-surface flex items-center gap-2">
              <Gauge className="w-4 h-4 text-primary" />
              Token Bucket Throttles
            </h2>
            <span className="text-[11px] font-mono text-on-surface-variant">
              Process 429s: {rateLimiter.totalBlocked ?? 0} · 24h DB:{" "}
              {stats?.recentRateLimitHits ?? 0}
            </span>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 text-xs">
            {profiles.map((p) => (
              <div
                key={p.prefix}
                className="p-2.5 rounded-2xl bg-surface-container/60 border border-outline/10"
              >
                <div className="flex items-center justify-between gap-1">
                  <span className="font-mono text-[10px] uppercase text-primary font-bold">
                    {p.prefix}
                  </span>
                  <span
                    className={`font-mono text-xs font-bold ${
                      p.blockedCount > 0 ? "text-amber-400" : "text-on-surface"
                    }`}
                  >
                    {p.blockedCount}
                  </span>
                </div>
                <p className="text-[11px] text-on-surface-variant truncate mt-0.5">
                  {p.label}
                </p>
                <p className="text-[10px] font-mono text-on-surface-variant/85">
                  {p.capacity} req / {p.windowLabel || "1m"} per IP
                </p>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Tabs & Bulk Controls */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => setTab("bans")}
            className={`px-4 py-2 rounded-xl text-xs font-bold uppercase ${
              tab === "bans"
                ? "bg-primary text-on-primary"
                : "bg-surface-container text-on-surface-variant"
            }`}
          >
            Active Bans ({bans.length})
          </button>
          <button
            type="button"
            onClick={() => setTab("logs")}
            className={`px-4 py-2 rounded-xl text-xs font-bold uppercase ${
              tab === "logs"
                ? "bg-primary text-on-primary"
                : "bg-surface-container text-on-surface-variant"
            }`}
          >
            Audit &amp; Throttle Feed ({logs.length})
          </button>
          <button
            type="button"
            onClick={() => setTab("ratelimit")}
            className={`inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-bold uppercase ${
              tab === "ratelimit"
                ? "bg-primary text-on-primary"
                : "bg-surface-container text-on-surface-variant"
            }`}
          >
            <Activity className="w-3.5 h-3.5" />
            Live 429 Stream ({recent429.length})
          </button>
        </div>

        <div className="flex gap-2">
          <button
            type="button"
            onClick={async () => {
              const res = await purgeSecurityLogsAction(30);
              if (res.success) {
                toast.success(res.message);
                handleRefresh();
              }
            }}
            className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-surface-container border border-outline/20 text-xs font-semibold text-on-surface-variant hover:text-on-surface"
          >
            <Trash2 className="w-3.5 h-3.5" />
            Purge &gt;30d
          </button>
          {bans.length > 0 && (
            <button
              type="button"
              onClick={async () => {
                if (!window.confirm("Flush all active IP bans?")) return;
                const res = await flushAllBansAction();
                if (res.success) {
                  toast.success(res.message);
                  handleRefresh();
                }
              }}
              className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-error/15 text-error text-xs font-bold"
            >
              Flush All Bans
            </button>
          )}
        </div>
      </div>

      {tab === "bans" && (
        <div className="space-y-3">
          {bans.length === 0 ? (
            <div className="p-10 text-center rounded-3xl border border-dashed border-outline/20 text-sm text-on-surface-variant">
              No IPs currently quarantined.
            </div>
          ) : (
            bans.map((b) => (
              <div
                key={b.id}
                className="p-4 rounded-2xl bg-surface-container-lowest/75 border border-outline/15 flex flex-wrap items-center justify-between gap-4"
              >
                <div>
                  <p className="font-mono font-bold text-sm text-on-surface">
                    {b.ipAddress}{" "}
                    {b.country && (
                      <span className="text-xs text-primary">({b.country})</span>
                    )}{" "}
                    <span className="text-[11px] font-normal text-on-surface-variant">
                      · {b.attemptCount || 1} strike(s)
                    </span>
                  </p>
                  <p className="text-xs text-on-surface-variant mt-0.5">
                    {b.reason} · Until{" "}
                    {format(new Date(b.blockedUntil), "MMM d, HH:mm")}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={async () => {
                    const res = await unbanIpAction(b.ipAddress);
                    if (res.success) {
                      toast.success(res.message);
                      handleRefresh();
                    }
                  }}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-emerald-500/15 text-emerald-400 text-xs font-bold"
                >
                  <Unlock className="w-3.5 h-3.5" />
                  Unban
                </button>
              </div>
            ))
          )}
        </div>
      )}

      {tab === "logs" && (
        <div className="space-y-4">
          <div className="flex flex-wrap gap-2">
            {[
              ["ALL", "All Events"],
              ["LOGIN", "Login Attempts"],
              ["HONEYPOT", "Honeypot Traps"],
              ["RATE_LIMIT", "Rate Limits (429)"],
            ].map(([key, label]) => (
              <button
                key={key}
                type="button"
                onClick={() => setLogFilter(key)}
                className={`px-3 py-1 rounded-lg text-[11px] font-mono font-bold uppercase ${
                  logFilter === key
                    ? "bg-primary/20 text-primary border border-primary/40"
                    : "bg-surface-container text-on-surface-variant border border-outline/10"
                }`}
              >
                {label}
              </button>
            ))}
          </div>

          {filteredLogs.length === 0 ? (
            <div className="p-10 text-center rounded-3xl border border-dashed border-outline/20 text-sm text-on-surface-variant">
              No matching security events recorded yet.
            </div>
          ) : (
            <div className="space-y-2.5">
              {filteredLogs.map((log) => (
                <div
                  key={log.id}
                  className="p-3.5 rounded-2xl bg-surface-container-lowest/75 border border-outline/15 flex flex-wrap items-center justify-between gap-3 text-xs"
                >
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span
                        className={`px-2 py-0.5 rounded font-mono text-[10px] font-bold ${
                          log.success
                            ? "bg-emerald-500/15 text-emerald-400"
                            : log.type?.includes("HONEYPOT")
                              ? "bg-amber-500/15 text-amber-400"
                              : log.type === "RATE_LIMIT"
                                ? "bg-violet-500/15 text-violet-300"
                                : "bg-error/15 text-error"
                        }`}
                      >
                        {log.type}
                      </span>
                      <span className="font-mono font-bold text-on-surface">
                        {log.ipAddress}
                      </span>
                      {log.country && (
                        <span className="font-mono text-[10px] text-primary">
                          ({log.country})
                        </span>
                      )}
                      <span className="text-on-surface-variant truncate">
                        → {log.identifier}
                      </span>
                    </div>
                    <p className="text-on-surface-variant mt-1">{log.reason}</p>
                    {log.userAgent && (
                      <p className="text-[10px] font-mono text-on-surface-variant/70 truncate mt-0.5">
                        UA: {log.userAgent}
                      </p>
                    )}
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <span className="font-mono text-[11px] text-on-surface-variant">
                      {format(new Date(log.createdAt), "MMM d, HH:mm")}
                    </span>
                    {!log.success && (
                      <button
                        type="button"
                        onClick={async () => {
                          const res = await quickBanIpAction(log.ipAddress);
                          if (res.success) {
                            toast.success(res.message);
                            handleRefresh();
                          }
                        }}
                        className="p-1.5 rounded-lg bg-error/15 text-error hover:bg-error hover:text-white"
                        title="Quick Ban IP"
                      >
                        <Ban className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {tab === "ratelimit" && (
        <div className="space-y-2.5">
          {recent429.length === 0 ? (
            <div className="p-10 text-center rounded-3xl border border-dashed border-outline/20 text-sm text-on-surface-variant">
              No Token Bucket 429 rejections in the current server process.
            </div>
          ) : (
            recent429.map((ev, idx) => (
              <div
                key={`${ev.ts}-${ev.ip}-${idx}`}
                className="p-3.5 rounded-2xl bg-surface-container-lowest/75 border border-outline/15 flex flex-wrap items-center justify-between gap-3 text-xs"
              >
                <div className="flex flex-wrap items-center gap-2 min-w-0">
                  <span className="px-2 py-0.5 rounded font-mono text-[10px] font-bold bg-violet-500/15 text-violet-300">
                    429 // {ev.profile}
                  </span>
                  <span className="font-mono font-bold text-on-surface">
                    {ev.ip}
                  </span>
                  <span className="text-on-surface-variant truncate">
                    → {ev.path || "/"} (Retry-After: {ev.retryAfterSeconds}s)
                  </span>
                </div>
                <div className="flex items-center gap-2">
                  <span className="font-mono text-[11px] text-on-surface-variant">
                    {format(new Date(ev.ts), "MMM d, HH:mm:ss")}
                  </span>
                  <button
                    type="button"
                    onClick={async () => {
                      const res = await quickBanIpAction(
                        ev.ip,
                        `Repeated 429 throttle (${ev.profile})`
                      );
                      if (res.success) {
                        toast.success(res.message);
                        handleRefresh();
                      }
                    }}
                    className="p-1.5 rounded-lg bg-error/15 text-error hover:bg-error hover:text-white"
                    title="Quick Ban IP"
                  >
                    <Ban className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            ))
          )}
        </div>
      )}

      {showBanModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 backdrop-blur-sm p-4">
          <form
            onSubmit={handleManualBan}
            className="w-full max-w-md rounded-3xl bg-surface-container border border-outline/20 p-6 space-y-4 shadow-2xl"
          >
            <h3 className="font-display text-lg font-bold text-on-surface flex items-center gap-2">
              <ShieldAlert className="w-5 h-5 text-primary" />
              Quarantine IP Address
            </h3>
            <input
              type="text"
              name="ipAddress"
              required
              placeholder="e.g. 203.0.113.42"
              className="w-full px-3.5 py-2.5 rounded-xl bg-surface-container-lowest border border-outline/20 text-sm font-mono text-on-surface"
            />
            <input
              type="text"
              name="reason"
              placeholder="Reason"
              className="w-full px-3.5 py-2.5 rounded-xl bg-surface-container-lowest border border-outline/20 text-sm text-on-surface"
            />
            <input
              type="number"
              name="durationHours"
              defaultValue={24}
              min={1}
              className="w-full px-3.5 py-2.5 rounded-xl bg-surface-container-lowest border border-outline/20 text-sm text-on-surface"
            />
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setShowBanModal(false)}
                className="px-4 py-2 rounded-xl bg-surface-container-high text-xs font-semibold text-on-surface"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="px-5 py-2 rounded-xl bg-primary text-on-primary text-xs font-bold"
              >
                Apply Quarantine
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
