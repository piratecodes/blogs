"use client";

import { useState, useMemo, useEffect } from "react";
import {
  Inbox,
  Trash2,
  Search,
  StickyNote,
  CalendarClock,
  Save,
  Loader2,
} from "lucide-react";
import DeskPageHero from "@/components/admin/layout/DeskPageHero";
import DeskPaginationBar from "@/components/admin/shared/DeskPaginationBar";
import StyledSelect from "@/components/shared/StyledSelect";
import { updateLeadStatus, deleteLead } from "@/actions/leads";
import { hasPermission, PERMISSIONS } from "@/lib/rbac";
import { format } from "date-fns";
import toast from "react-hot-toast";

const STATUS_OPTIONS = [
  "NEW",
  "CONTACTED",
  "IN_PROGRESS",
  "DEAL_CLOSED",
  "CANCELLED",
];

function toDateInput(val) {
  if (!val) return "";
  const d = new Date(val);
  if (Number.isNaN(d.getTime())) return "";
  return d.toISOString().slice(0, 10);
}

export default function LeadsClient({ initialLeads, userRole = "SUPER_ADMIN" }) {
  const canDeleteLead = hasPermission(userRole, PERMISSIONS.LEADS_DELETE);
  const [leads, setLeads] = useState(initialLeads || []);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("ALL");
  const [draftNotes, setDraftNotes] = useState({});
  const [draftReminders, setDraftReminders] = useState({});
  const [savingId, setSavingId] = useState(null);
  const [currentPage, setCurrentPage] = useState(1);
  const [itemsPerPage, setItemsPerPage] = useState(10);

  useEffect(() => {
    setLeads(initialLeads || []);
  }, [initialLeads]);

  const countsByStatus = useMemo(() => {
    const counts = { ALL: leads.length };
    for (const s of STATUS_OPTIONS) counts[s] = 0;
    for (const l of leads) {
      if (counts[l.status] !== undefined) counts[l.status] += 1;
    }
    return counts;
  }, [leads]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return leads.filter((l) => {
      if (statusFilter !== "ALL" && l.status !== statusFilter) return false;
      if (!q) return true;
      return (
        `${l.firstName} ${l.lastName || ""}`.toLowerCase().includes(q) ||
        l.email?.toLowerCase().includes(q) ||
        l.phone?.toLowerCase().includes(q) ||
        l.comments?.toLowerCase().includes(q) ||
        l.adminNotes?.toLowerCase().includes(q)
      );
    });
  }, [leads, search, statusFilter]);

  useEffect(() => {
    setCurrentPage(1);
  }, [search, statusFilter, itemsPerPage]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / itemsPerPage));
  const paginated = filtered.slice(
    (currentPage - 1) * itemsPerPage,
    currentPage * itemsPerPage
  );

  const handleStatus = async (id, status) => {
    const res = await updateLeadStatus(id, { status });
    if (res.success) {
      setLeads((prev) => prev.map((l) => (l.id === id ? res.lead : l)));
      toast.success(`Status updated to ${status}`);
    } else {
      toast.error(res.error || "Failed to update status");
    }
  };

  const handleSaveNotes = async (lead) => {
    const notesVal =
      draftNotes[lead.id] !== undefined
        ? draftNotes[lead.id]
        : lead.adminNotes || "";
    const reminderVal =
      draftReminders[lead.id] !== undefined
        ? draftReminders[lead.id]
        : toDateInput(lead.reminderDate);

    setSavingId(lead.id);
    try {
      const res = await updateLeadStatus(lead.id, {
        adminNotes: notesVal,
        reminderDate: reminderVal || null,
      });
      if (res.success) {
        setLeads((prev) => prev.map((l) => (l.id === lead.id ? res.lead : l)));
        toast.success("CRM notes & reminder saved");
      } else {
        toast.error(res.error || "Failed to save CRM notes");
      }
    } finally {
      setSavingId(null);
    }
  };

  const handleDelete = async (id) => {
    if (!window.confirm("Delete this inquiry permanently?")) return;
    const res = await deleteLead(id);
    if (res.success) {
      setLeads((prev) => prev.filter((l) => l.id !== id));
      toast.success("Inquiry deleted");
    } else {
      toast.error(res.error || "Failed to delete inquiry");
    }
  };

  return (
    <div className="space-y-6 pb-12">
      <DeskPageHero
        title="Leads & Inquiries"
        description="Filter incoming submissions, record internal CRM notes, schedule follow-up reminders, and manage deal statuses."
        iconNode={<Inbox className="w-6 h-6 text-primary" />}
        stats={[
          { label: "Total", value: leads.length },
          {
            label: "New",
            value: countsByStatus.NEW,
            pulsingDot: true,
            colorClass: "bg-primary/10 border-primary/25 text-primary",
          },
          {
            label: "Closed",
            value: countsByStatus.DEAL_CLOSED,
            colorClass: "bg-emerald-500/10 border-emerald-500/25 text-emerald-400",
          },
        ]}
      />

      {/* Search + Status Pills */}
      <div className="space-y-3">
        <div className="bg-surface-container-lowest/75 border border-outline/15 rounded-2xl p-3 flex flex-col sm:flex-row items-center gap-3">
          <div className="relative flex-1 w-full">
            <Search className="w-4 h-4 text-on-surface-variant absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search name, email, phone, inquiry text, or CRM notes..."
              className="w-full pl-10 pr-4 py-2 rounded-xl bg-surface-container border border-outline/20 text-xs sm:text-sm text-on-surface focus:border-primary focus:outline-none"
            />
          </div>
        </div>

        <div className="flex flex-wrap gap-2">
          {["ALL", ...STATUS_OPTIONS].map((st) => (
            <button
              key={st}
              type="button"
              onClick={() => setStatusFilter(st)}
              className={`px-3.5 py-1.5 rounded-xl text-[11px] font-display font-bold uppercase tracking-wider transition-colors cursor-pointer ${
                statusFilter === st
                  ? "bg-primary text-on-primary shadow-sm"
                  : "bg-surface-container border border-outline/15 text-on-surface-variant hover:text-on-surface"
              }`}
            >
              {st.replace(/_/g, " ")} ({countsByStatus[st] ?? 0})
            </button>
          ))}
        </div>
      </div>

      {/* Leads Cards */}
      <div className="space-y-4">
        {paginated.length === 0 ? (
          <div className="p-12 text-center rounded-3xl border border-dashed border-outline/20 text-sm text-on-surface-variant">
            No inquiries match your filter.
          </div>
        ) : (
          paginated.map((lead) => {
            const noteVal =
              draftNotes[lead.id] !== undefined
                ? draftNotes[lead.id]
                : lead.adminNotes || "";
            const reminderVal =
              draftReminders[lead.id] !== undefined
                ? draftReminders[lead.id]
                : toDateInput(lead.reminderDate);
            const hasNoteChanges =
              noteVal !== (lead.adminNotes || "") ||
              reminderVal !== toDateInput(lead.reminderDate);

            return (
              <div
                key={lead.id}
                className="p-5 rounded-3xl bg-surface-container-lowest/75 border border-outline/15 space-y-3.5"
              >
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <h3 className="font-display font-bold text-base text-on-surface">
                        {lead.firstName} {lead.lastName}
                      </h3>
                      {lead.requiresNda && (
                        <span className="text-[10px] font-mono font-bold px-2 py-0.5 rounded bg-amber-500/15 text-amber-400">
                          NDA REQUESTED
                        </span>
                      )}
                      {lead.reminderDate && (
                        <span className="inline-flex items-center gap-1 text-[10px] font-mono font-bold px-2 py-0.5 rounded bg-sky-500/15 text-sky-400">
                          <CalendarClock className="w-3 h-3" />
                          Follow-up: {format(new Date(lead.reminderDate), "MMM d, yyyy")}
                        </span>
                      )}
                    </div>
                    <p className="text-xs font-mono text-primary mt-0.5 break-all">
                      {lead.email} {lead.phone ? `· ${lead.phone}` : ""}
                    </p>
                  </div>

                  <div className="flex items-center gap-2 shrink-0">
                    <div className="w-40">
                      <StyledSelect
                        value={lead.status}
                        onChange={(val) => handleStatus(lead.id, val)}
                        options={STATUS_OPTIONS}
                        className="text-xs font-bold"
                      />
                    </div>
                    {canDeleteLead && (
                      <button
                        type="button"
                        onClick={() => handleDelete(lead.id)}
                        className="p-2 rounded-xl bg-error/15 text-error hover:bg-error hover:text-white cursor-pointer"
                        title="Delete lead"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    )}
                  </div>
                </div>

                {lead.comments && (
                  <p className="text-sm text-on-surface-variant whitespace-pre-wrap bg-surface-container/50 p-3.5 rounded-2xl">
                    {lead.comments}
                  </p>
                )}

                {/* Internal CRM Notes & Follow-Up Reminder */}
                <div className="p-3.5 rounded-2xl bg-surface-container/40 border border-outline/15 space-y-2.5">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="inline-flex items-center gap-1.5 text-[11px] font-display font-bold uppercase tracking-wider text-on-surface-variant">
                      <StickyNote className="w-3.5 h-3.5 text-primary" />
                      Internal CRM Notes & Follow-Up
                    </span>
                    <div className="flex items-center gap-2">
                      <label className="text-[11px] font-mono text-on-surface-variant">
                        Reminder:
                      </label>
                      <input
                        type="date"
                        value={reminderVal}
                        onChange={(e) =>
                          setDraftReminders((prev) => ({
                            ...prev,
                            [lead.id]: e.target.value,
                          }))
                        }
                        className="px-2.5 py-1 rounded-lg bg-surface-container-lowest border border-outline/20 text-xs font-mono text-on-surface"
                      />
                    </div>
                  </div>
                  <div className="flex flex-col sm:flex-row gap-2">
                    <textarea
                      rows={2}
                      value={noteVal}
                      onChange={(e) =>
                        setDraftNotes((prev) => ({
                          ...prev,
                          [lead.id]: e.target.value,
                        }))
                      }
                      placeholder="Add internal status note, quote details, or call summary..."
                      className="flex-1 px-3 py-2 rounded-xl bg-surface-container-lowest border border-outline/20 text-xs text-on-surface"
                    />
                    <button
                      type="button"
                      disabled={savingId === lead.id || !hasNoteChanges}
                      onClick={() => handleSaveNotes(lead)}
                      className="inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-xl bg-primary text-on-primary text-xs font-bold disabled:opacity-40 shrink-0 self-end sm:self-stretch cursor-pointer"
                    >
                      {savingId === lead.id ? (
                        <Loader2 className="w-3.5 h-3.5 animate-spin" />
                      ) : (
                        <Save className="w-3.5 h-3.5" />
                      )}
                      Save Note
                    </button>
                  </div>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] font-mono text-on-surface-variant">
                  <span>Timeline: {lead.timeline}</span>
                  <span>{format(new Date(lead.createdAt), "MMM d, yyyy HH:mm")}</span>
                </div>
              </div>
            );
          })
        )}
      </div>

      {filtered.length > 0 && (
        <DeskPaginationBar
          currentPage={currentPage}
          totalPages={totalPages}
          totalItems={filtered.length}
          itemsPerPage={itemsPerPage}
          onPageChange={setCurrentPage}
          onItemsPerPageChange={setItemsPerPage}
          itemsPerPageOptions={[10, 20, 50]}
        />
      )}
    </div>
  );
}
