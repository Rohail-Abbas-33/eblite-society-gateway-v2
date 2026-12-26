import React, { useMemo, useState } from 'react';
import {
  Activity,
  CheckCircle2,
  ClipboardList,
  MessageSquarePlus,
  Share2,
  ShieldCheck,
  Users,
} from 'lucide-react';
import { useGateway } from '../context/GatewayContext';
import { DIRECTORY_SLOTS } from '../data/societyData';
import { buildMentorReportWhatsAppMessage, shareTextViaWhatsApp } from '../lib/whatsappShare';
import type { DirectoryGroup } from '../types';

const GROUP_LABELS: { key: DirectoryGroup; label: string }[] = [
  { key: 'Executive', label: 'Executive Cabinet' },
  { key: 'Mentor', label: 'Society Mentor' },
  { key: 'Finance', label: 'Finance Team' },
  { key: 'Secretariat', label: 'General Secretaries' },
  { key: 'JuniorCore', label: 'Junior Core' },
  { key: 'Production', label: 'Team Production House' },
];

export const MentorReportPanel: React.FC = () => {
  const {
    directoryAppointments,
    events,
    allRegistrations,
    feedbackList,
    auditLogs,
    isAdminOrMentor,
    recordMentorReview,
    showToast,
  } = useGateway();

  const [reviewRole, setReviewRole] = useState<string>('Team Production House');
  const [reviewNote, setReviewNote] = useState<string>('');
  const [submitting, setSubmitting] = useState(false);

  const reportData = useMemo(() => {
    const groups = GROUP_LABELS.map(({ key, label }) => {
      const slots = DIRECTORY_SLOTS.filter((s) => s.group === key);
      const filled = slots.filter((s) => Boolean(directoryAppointments[s.slotId])).length;
      const open = slots.length - filled;
      const fillPct = slots.length > 0 ? Math.round((filled / slots.length) * 100) : 0;
      const status =
        fillPct >= 80 ? 'Strong' : fillPct >= 40 ? 'Active' : filled > 0 ? 'Building' : 'Vacant';
      return {
        key,
        label,
        total: slots.length,
        filled,
        open,
        fillPct,
        status,
      };
    });

    const totalFilled = groups.reduce((acc, g) => acc + g.filled, 0);
    const totalSlots = DIRECTORY_SLOTS.length;
    const totalCheckIns = allRegistrations.filter((r) => r.checkedIn).length;
    const liveEvents = events.filter((e) => e.status === 'live').length;
    const completedEvents = events.filter((e) => e.status === 'completed').length;
    const openFeedback = feedbackList.filter((f) => f.status !== 'resolved').length;
    const assignmentCount = auditLogs.filter(
      (l) => l.action === 'assign_role' || l.action === 'approve_exec'
    ).length;

    return {
      groups,
      totalFilled,
      totalSlots,
      totalCheckIns,
      totalRegistrations: allRegistrations.length,
      liveEvents,
      completedEvents,
      openFeedback,
      assignmentCount,
    };
  }, [directoryAppointments, events, allRegistrations, feedbackList, auditLogs]);

  if (!isAdminOrMentor) return null;

  const handleShareWhatsApp = async () => {
    const lines = [
      `Total Slots Filled: ${reportData.totalFilled}/${reportData.totalSlots}`,
      `Live Events: ${reportData.liveEvents} | Completed: ${reportData.completedEvents}`,
      `VIP QR Registrations: ${reportData.totalRegistrations} | Checked-In: ${reportData.totalCheckIns}`,
      `Pending Feedback: ${reportData.openFeedback} | Logged Role Actions: ${auditLogs.length}`,
      ``,
      `*Role-Wise Team Readiness:*`,
      ...reportData.groups.map(
        (g) => `• ${g.label}: ${g.filled}/${g.total} (${g.fillPct}% — ${g.status})`
      ),
    ];
    const message = buildMentorReportWhatsAppMessage(lines);
    const mode = await shareTextViaWhatsApp('EBLITE Mentor Performance Report', message);
    showToast(
      mode === 'native'
        ? 'Performance report opened in device share sheet.'
        : 'Opening WhatsApp with formatted Mentor Performance Report.',
      'success'
    );
  };

  const handleSubmitReview = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!reviewNote.trim()) return;
    setSubmitting(true);
    try {
      await recordMentorReview(reviewRole, reviewNote);
      setReviewNote('');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <section className="glass-executive rounded-3xl p-5 sm:p-6 space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-start gap-3">
          <div className="w-10 h-10 rounded-xl bg-[#E5C67E]/15 text-[#9A6B16] dark:text-[#E5C67E] border border-[#E5C67E]/35 flex items-center justify-center shrink-0">
            <ClipboardList className="w-5 h-5" />
          </div>
          <div>
            <h2 className="font-display text-lg font-bold text-[#050B18] dark:text-white">
              Mentor Role-Wise Performance Report
            </h2>
            <p className="text-xs text-slate-700 dark:text-[#E2E8F0] mt-0.5">
              Live staffing, event check-ins, approvals, and immutable assignment audit log across all {reportData.totalSlots} society roles.
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={handleShareWhatsApp}
          className="min-h-[44px] inline-flex items-center justify-center gap-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 px-4 text-sm font-bold text-white shadow-sm whitespace-nowrap shrink-0 transition-colors"
        >
          <Share2 className="w-4 h-4" />
          Share Report via WhatsApp
        </button>
      </div>

      {/* Top KPI Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <div className="rounded-2xl bg-white/85 dark:bg-[#050B18]/80 border border-slate-200 dark:border-white/12 p-4">
          <p className="text-xs font-semibold text-slate-600 dark:text-[#CBD5E1] inline-flex items-center gap-1.5">
            <Users className="w-3.5 h-3.5" />
            Filled Roles
          </p>
          <p className="font-mono text-2xl font-bold tabular-nums text-[#050B18] dark:text-[#E5C67E] mt-1">
            {reportData.totalFilled}/{reportData.totalSlots}
          </p>
        </div>
        <div className="rounded-2xl bg-white/85 dark:bg-[#050B18]/80 border border-slate-200 dark:border-white/12 p-4">
          <p className="text-xs font-semibold text-slate-600 dark:text-[#CBD5E1] inline-flex items-center gap-1.5">
            <CheckCircle2 className="w-3.5 h-3.5" />
            QR Check-Ins
          </p>
          <p className="font-mono text-2xl font-bold tabular-nums text-[#050B18] dark:text-white mt-1">
            {reportData.totalCheckIns}/{reportData.totalRegistrations}
          </p>
        </div>
        <div className="rounded-2xl bg-white/85 dark:bg-[#050B18]/80 border border-slate-200 dark:border-white/12 p-4">
          <p className="text-xs font-semibold text-slate-600 dark:text-[#CBD5E1] inline-flex items-center gap-1.5">
            <Activity className="w-3.5 h-3.5" />
            Live / Done Events
          </p>
          <p className="font-mono text-2xl font-bold tabular-nums text-[#050B18] dark:text-white mt-1">
            {reportData.liveEvents} / {reportData.completedEvents}
          </p>
        </div>
        <div className="rounded-2xl bg-white/85 dark:bg-[#050B18]/80 border border-slate-200 dark:border-white/12 p-4">
          <p className="text-xs font-semibold text-slate-600 dark:text-[#CBD5E1] inline-flex items-center gap-1.5">
            <ShieldCheck className="w-3.5 h-3.5" />
            Audit Actions
          </p>
          <p className="font-mono text-2xl font-bold tabular-nums text-[#050B18] dark:text-white mt-1">
            {auditLogs.length}
          </p>
        </div>
      </div>

      {/* Role-Wise Team Readiness Breakdown */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
        {reportData.groups.map((g) => (
          <div
            key={g.key}
            className="rounded-2xl bg-white/85 dark:bg-[#050B18]/75 border border-slate-200 dark:border-white/12 p-4 space-y-2"
          >
            <div className="flex items-center justify-between gap-2">
              <p className="text-sm font-bold text-[#050B18] dark:text-white">{g.label}</p>
              <span
                className={`text-[11px] font-mono font-bold px-2 py-0.5 rounded-lg border ${
                  g.status === 'Strong'
                    ? 'bg-emerald-500/15 border-emerald-500/35 text-emerald-700 dark:text-emerald-300'
                    : g.status === 'Active'
                    ? 'bg-[#E5C67E]/15 border-[#E5C67E]/40 text-[#9A6B16] dark:text-[#E5C67E]'
                    : g.status === 'Building'
                    ? 'bg-blue-500/15 border-blue-500/35 text-blue-700 dark:text-blue-300'
                    : 'bg-slate-200/70 dark:bg-white/10 border-slate-300 dark:border-white/15 text-slate-700 dark:text-[#CBD5E1]'
                }`}
              >
                {g.status}
              </span>
            </div>
            <div className="w-full h-2 rounded-full bg-slate-200 dark:bg-white/10 overflow-hidden">
              <div
                className="h-full bg-[#9A6B16] dark:bg-[#E5C67E] transition-all"
                style={{ width: `${g.fillPct}%` }}
              />
            </div>
            <p className="text-xs font-mono text-slate-600 dark:text-[#CBD5E1] tabular-nums">
              {g.filled} filled · {g.open} open · {g.fillPct}% staffed
            </p>
          </div>
        ))}
      </div>

      {/* Add Mentor Review Note + Recent Immutable Audit Log */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        <form
          onSubmit={handleSubmitReview}
          className="lg:col-span-5 rounded-2xl bg-slate-50/90 dark:bg-[#050B18]/75 border border-slate-200 dark:border-white/12 p-4 space-y-3"
        >
          <h3 className="text-sm font-bold text-[#050B18] dark:text-white inline-flex items-center gap-2">
            <MessageSquarePlus className="w-4 h-4 text-[#9A6B16] dark:text-[#E5C67E]" />
            Log Team Review Note
          </h3>
          <div>
            <label className="block text-xs font-semibold text-slate-700 dark:text-[#E2E8F0] mb-1">
              Target Wing / Role
            </label>
            <select
              value={reviewRole}
              onChange={(e) => setReviewRole(e.target.value)}
              className="w-full min-h-[40px] rounded-xl bg-white dark:bg-[#0F1D3A]/85 border border-slate-300 dark:border-white/15 px-3 text-xs font-semibold text-[#050B18] dark:text-white"
            >
              {GROUP_LABELS.map((g) => (
                <option key={g.key} value={g.label}>
                  {g.label}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700 dark:text-[#E2E8F0] mb-1">
              Observation / Action Item
            </label>
            <textarea
              rows={3}
              maxLength={600}
              required
              value={reviewNote}
              onChange={(e) => setReviewNote(e.target.value)}
              placeholder="e.g., Team Production House covered seminar stage audio well; assign backup editor before Sports Gala."
              className="w-full rounded-xl bg-white dark:bg-[#0F1D3A]/85 border border-slate-300 dark:border-white/15 p-3 text-xs text-[#050B18] dark:text-white placeholder:text-slate-400"
            />
          </div>
          <button
            type="submit"
            disabled={submitting}
            className="w-full min-h-[42px] rounded-xl bg-[#050B18] dark:bg-[#E5C67E] text-xs font-bold text-white dark:text-[#050B18] hover:opacity-90 disabled:opacity-50"
          >
            {submitting ? 'Logging...' : 'Save Review to Audit Log'}
          </button>
        </form>

        <div className="lg:col-span-7 rounded-2xl bg-slate-50/90 dark:bg-[#050B18]/75 border border-slate-200 dark:border-white/12 p-4 space-y-3">
          <h3 className="text-sm font-bold text-[#050B18] dark:text-white">
            Immutable Assignment &amp; Review Audit Log ({auditLogs.length})
          </h3>
          {auditLogs.length === 0 ? (
            <p className="text-xs text-slate-600 dark:text-[#CBD5E1] py-4">
              No audit entries recorded yet. Every role assignment, revocation, approval, and mentor review is logged automatically.
            </p>
          ) : (
            <div className="space-y-2 max-h-64 overflow-y-auto pr-1">
              {auditLogs.slice(0, 20).map((log) => (
                <div
                  key={log.id}
                  className="rounded-xl bg-white dark:bg-[#0F1D3A]/75 border border-slate-200 dark:border-white/10 p-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2"
                >
                  <div className="min-w-0">
                    <p className="text-xs font-bold text-[#050B18] dark:text-white truncate">
                      {log.roleTitle || 'Society'} —{' '}
                      <span className="font-normal text-slate-700 dark:text-[#E2E8F0]">
                        {log.details}
                      </span>
                    </p>
                    <p className="text-[11px] font-mono text-slate-500 dark:text-[#CBD5E1] mt-0.5">
                      By {log.actorRole} ({log.actorEmail || 'verified'})
                    </p>
                  </div>
                  <span className="text-[11px] font-mono font-semibold px-2 py-0.5 rounded-lg bg-[#E5C67E]/15 text-[#9A6B16] dark:text-[#E5C67E] border border-[#E5C67E]/30 whitespace-nowrap shrink-0 self-start sm:self-center">
                    {log.action.replace('_', ' ')}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </section>
  );
};
