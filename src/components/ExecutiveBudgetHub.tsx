import React, { useMemo, useState } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  ClipboardCheck,
  DollarSign,
  Edit3,
  ExternalLink,
  FileSpreadsheet,
  Lock,
  MessageSquare,
  Phone,
  Save,
  ShieldAlert,
  ShieldCheck,
  TrendingDown,
  TrendingUp,
  Upload,
  X,
} from 'lucide-react';
import { getDownloadURL, ref as storageRef, uploadBytesResumable } from 'firebase/storage';
import { useGateway } from '../context/GatewayContext';
import { storage } from '../lib/firebase';
import type { BudgetAuditStatus, ExecutiveBudget, SocietyEvent } from '../types';

function formatPKR(amount: number): string {
  return `PKR ${Math.abs(amount).toLocaleString('en-PK')}`;
}

export const ExecutiveBudgetHub: React.FC = () => {
  const {
    isAdmin,
    isSuperAdmin,
    isPresidentOrVP,
    isFinanceMember,
    isFinanceApprover,
    canAccessBudget,
    userRole,
    events,
    executiveBudgets,
    helpline,
    saveExecutiveBudgetAdmin,
    submitSupervisorAuditAdmin,
    saveHelplineAdmin,
  } = useGateway();
  const canEditLedger = isPresidentOrVP || isFinanceMember;
  const activeRoleTitle = isSuperAdmin
    ? 'Super Admin'
    : isFinanceMember && !isAdmin
      ? 'Finance Team'
      : userRole;

  const [auditFilter, setAuditFilter] = useState<'all' | BudgetAuditStatus | 'unallocated'>('all');
  const [editingLedgerEvent, setEditingLedgerEvent] = useState<SocietyEvent | null>(null);
  const [auditingEvent, setAuditingEvent] = useState<SocietyEvent | null>(null);

  // Executive Helpline Editor state
  const [campusSecurity, setCampusSecurity] = useState(helpline.campusSecurity);
  const [medicalCenter, setMedicalCenter] = useState(helpline.medicalCenter);
  const [departmentDesk, setDepartmentDesk] = useState(helpline.departmentDesk);
  const [additionalLabel, setAdditionalLabel] = useState(helpline.additionalHelplineLabel || '');
  const [additionalNumber, setAdditionalNumber] = useState(helpline.additionalHelplineNumber || '');
  const [savingHelpline, setSavingHelpline] = useState(false);

  // Sync helpline inputs when cloud updates arrive
  React.useEffect(() => {
    setCampusSecurity(helpline.campusSecurity);
    setMedicalCenter(helpline.medicalCenter);
    setDepartmentDesk(helpline.departmentDesk);
    setAdditionalLabel(helpline.additionalHelplineLabel || '');
    setAdditionalNumber(helpline.additionalHelplineNumber || '');
  }, [helpline]);

  // Strict UI isolation guard (backed by Firestore rules)
  if (!canAccessBudget) {
    return (
      <section className="mx-auto max-w-3xl px-4 sm:px-6 py-16">
        <div className="glass-executive rounded-3xl p-8 text-center space-y-4">
          <div className="w-14 h-14 mx-auto rounded-2xl bg-[#E11D48]/15 border border-[#E11D48]/35 text-[#E11D48] dark:text-[#FB7185] flex items-center justify-center">
            <Lock className="w-7 h-7" />
          </div>
          <h1 className="font-display text-2xl font-bold text-[#050B18] dark:text-white">
            Restricted Finance &amp; Executive Vault
          </h1>
          <p className="text-sm text-slate-700 dark:text-[#CBD5E1] max-w-md mx-auto leading-relaxed">
            The Executive Budget &amp; Audit Hub is restricted to the Super Admin, President, Vice President, Faculty Supervisor, and appointed Finance Team members.
          </p>
        </div>
      </section>
    );
  }

  const rows = useMemo(() => {
    return events.map((evt) => {
      const budget = executiveBudgets[evt.id] ?? null;
      return { event: evt, budget };
    });
  }, [events, executiveBudgets]);

  const filteredRows = useMemo(() => {
    return rows.filter(({ budget }) => {
      if (auditFilter === 'all') return true;
      if (auditFilter === 'unallocated') return !budget;
      return budget?.auditStatus === auditFilter;
    });
  }, [rows, auditFilter]);

  const totals = useMemo(() => {
    let allocated = 0;
    let spent = 0;
    let approved = 0;
    let pending = 0;
    let revision = 0;
    for (const b of Object.values(executiveBudgets)) {
      allocated += b.allocatedAmount || 0;
      spent += b.actualExpenditure || 0;
      if (b.auditStatus === 'approved') approved += 1;
      else if (b.auditStatus === 'revision_requested') revision += 1;
      else pending += 1;
    }
    return {
      allocated,
      spent,
      net: allocated - spent,
      approved,
      pending,
      revision,
      tracked: Object.keys(executiveBudgets).length,
    };
  }, [executiveBudgets]);

  const handleSaveHelpline = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingHelpline(true);
    try {
      await saveHelplineAdmin({
        campusSecurity,
        medicalCenter,
        departmentDesk,
        additionalHelplineLabel: additionalLabel,
        additionalHelplineNumber: additionalNumber,
      });
    } finally {
      setSavingHelpline(false);
    }
  };

  return (
    <section className="mx-auto max-w-7xl px-4 sm:px-6 py-6 space-y-8">
      {/* Executive Vault Header */}
      <div className="glass-executive rounded-3xl p-6 sm:p-8 flex flex-col lg:flex-row lg:items-center justify-between gap-5">
        <div className="space-y-2">
          <div className="inline-flex items-center gap-2 text-xs font-semibold text-[#9A6B16] dark:text-[#E5C67E]">
            <Lock className="w-3.5 h-3.5" />
            Protected Financial Vault · {activeRoleTitle} Access
          </div>
          <h1 className="text-2xl sm:text-3xl font-display font-bold tracking-tight text-[#050B18] dark:text-white">
            Executive Budget &amp; Audit Hub
          </h1>
          <p className="text-sm text-slate-700 dark:text-[#CBD5E1] max-w-2xl leading-relaxed">
            Completely isolated from public schedules and general members.{' '}
            {isFinanceApprover
              ? `As ${activeRoleTitle}, you can add/edit financial figures, attach receipts, and issue official Approve or Request Revision decisions.`
              : isFinanceMember
                ? 'As Finance Team member, you can draft event budgets, upload receipt links, and submit entries for executive approval. Final approval stays with the President, Supervisor, or Super Admin.'
                : 'As Vice President, manage per-event budgets and receipts below. Approvals are issued by the President, Faculty Supervisor, or Super Admin.'}
          </p>
        </div>

        <div className="rounded-2xl bg-slate-100/80 dark:bg-[#050B18]/75 border border-slate-200 dark:border-[#E5C67E]/30 px-4 py-3 text-xs space-y-1 shrink-0">
          <p className="font-semibold text-[#050B18] dark:text-white inline-flex items-center gap-1.5">
            {isFinanceApprover ? (
              <ClipboardCheck className="w-4 h-4 text-[#E5C67E]" />
            ) : (
              <FileSpreadsheet className="w-4 h-4 text-[#E5C67E]" />
            )}
            Active Authority: {activeRoleTitle}
          </p>
          <p className="text-slate-600 dark:text-[#CBD5E1]">
            {isFinanceApprover
              ? 'Full Ledger, Receipt & Approval Authority'
              : isFinanceMember
                ? 'Draft Expenses & Receipts · Approval Required'
                : 'Ledger & Receipt Management Enabled'}
          </p>
        </div>
      </div>

      {/* Executive Financial Portfolio KPIs */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="glass-executive rounded-2xl p-5">
          <p className="text-xs font-medium text-slate-600 dark:text-[#CBD5E1]">
            Total Allocated Budget
          </p>
          <p className="text-2xl font-bold font-mono tabular-nums text-[#050B18] dark:text-white mt-1.5">
            {formatPKR(totals.allocated)}
          </p>
          <p className="text-xs text-slate-600 dark:text-[#CBD5E1]/80 mt-1">
            Across {totals.tracked} budgeted events
          </p>
        </div>

        <div className="glass-panel rounded-2xl p-5">
          <p className="text-xs font-medium text-slate-600 dark:text-[#CBD5E1]">
            Total Actual Expenditures
          </p>
          <p className="text-2xl font-bold font-mono tabular-nums text-[#050B18] dark:text-white mt-1.5">
            {formatPKR(totals.spent)}
          </p>
          <p className="text-xs text-slate-600 dark:text-[#CBD5E1]/80 mt-1">
            {totals.allocated > 0
              ? `${Math.round((totals.spent / totals.allocated) * 100)}% of total allocation`
              : 'No expenditures logged yet'}
          </p>
        </div>

        <div className="glass-panel rounded-2xl p-5">
          <p className="text-xs font-medium text-slate-600 dark:text-[#CBD5E1]">
            {totals.net >= 0 ? 'Net Society Savings' : 'Net Financial Deficit'}
          </p>
          <p
            className={`text-2xl font-bold font-mono tabular-nums mt-1.5 inline-flex items-center gap-1.5 ${
              totals.net >= 0
                ? 'text-emerald-600 dark:text-emerald-400'
                : 'text-[#E11D48] dark:text-[#FB7185]'
            }`}
          >
            {totals.net >= 0 ? (
              <TrendingUp className="w-5 h-5" />
            ) : (
              <TrendingDown className="w-5 h-5" />
            )}
            {formatPKR(totals.net)}
          </p>
          <p className="text-xs text-slate-600 dark:text-[#CBD5E1]/80 mt-1">
            Private executive balance
          </p>
        </div>

        <div className="glass-executive rounded-2xl p-5">
          <p className="text-xs font-medium text-slate-600 dark:text-[#CBD5E1]">
            Supervisor Audit Status
          </p>
          <p className="text-2xl font-bold font-mono tabular-nums text-[#9A6B16] dark:text-[#E5C67E] mt-1.5">
            {totals.approved} / {totals.tracked}
          </p>
          <p className="text-xs text-slate-600 dark:text-[#CBD5E1]/80 mt-1">
            Approved · {totals.pending} pending · {totals.revision} revision
          </p>
        </div>
      </div>

      {/* Event Financial Ledgers & Supervisor Audit Portal */}
      <div className="space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h2 className="text-xl sm:text-2xl font-display font-bold text-[#050B18] dark:text-white">
              Event Financial Ledgers &amp; Supervisor Audit Portal
            </h2>
            <p className="text-xs sm:text-sm text-slate-700 dark:text-[#CBD5E1] mt-0.5">
              Zero financial fields are exposed on public event cards. All budgets live exclusively in this encrypted executive hub.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-1.5 p-1 rounded-xl bg-slate-100 dark:bg-[#0F1D3A]/75 border border-slate-200 dark:border-white/12">
            {(
              [
                { id: 'all', label: 'All Events' },
                { id: 'pending_review', label: 'Pending Audit' },
                { id: 'approved', label: 'Approved' },
                { id: 'revision_requested', label: 'Revision' },
                { id: 'unallocated', label: 'Unbudgeted' },
              ] as const
            ).map((f) => (
              <button
                key={f.id}
                type="button"
                onClick={() => setAuditFilter(f.id)}
                className={`min-h-[36px] px-3 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap ${
                  auditFilter === f.id
                    ? 'bg-[#050B18] dark:bg-[#E5C67E] text-white dark:text-[#050B18]'
                    : 'text-slate-700 dark:text-[#CBD5E1] hover:text-[#050B18] dark:hover:text-white'
                }`}
              >
                {f.label}
              </button>
            ))}
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          {filteredRows.map(({ event, budget }) => {
            const allocated = budget?.allocatedAmount ?? 0;
            const spent = budget?.actualExpenditure ?? 0;
            const diff = allocated - spent;
            const utilPct = allocated > 0 ? Math.min(100, Math.round((spent / allocated) * 100)) : 0;

            return (
              <article
                key={event.id}
                className="glass-panel rounded-2xl p-5 flex flex-col justify-between gap-4 hover:border-[#E5C67E]/45 transition-colors"
              >
                <div className="space-y-3">
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <p className="text-xs font-medium text-slate-600 dark:text-[#CBD5E1]">
                        {event.category} · <span className="font-mono">{event.startTime}</span>
                      </p>
                      <h3 className="text-base sm:text-lg font-bold text-[#050B18] dark:text-white mt-0.5 leading-snug">
                        {event.title}
                      </h3>
                    </div>

                    {budget ? (
                      <span
                        className={`shrink-0 px-2.5 py-1 rounded-lg text-[13px] font-semibold border whitespace-nowrap ${
                          budget.auditStatus === 'approved'
                            ? 'bg-emerald-500/15 border-emerald-500/35 text-emerald-700 dark:text-emerald-300'
                            : budget.auditStatus === 'revision_requested'
                              ? 'bg-[#E11D48]/15 border-[#E11D48]/35 text-[#E11D48] dark:text-[#FB7185]'
                              : 'bg-[#E5C67E]/15 border-[#E5C67E]/40 text-[#9A6B16] dark:text-[#E5C67E]'
                        }`}
                      >
                        {budget.auditStatus === 'approved'
                          ? 'Supervisor Approved'
                          : budget.auditStatus === 'revision_requested'
                            ? 'Revision Requested'
                            : 'Pending Audit'}
                      </span>
                    ) : (
                      <span className="shrink-0 px-2.5 py-1 rounded-lg text-[13px] font-medium bg-slate-100 dark:bg-white/5 border border-slate-200 dark:border-white/10 text-slate-700 dark:text-[#E2E8F0] whitespace-nowrap">
                        Not Budgeted
                      </span>
                    )}
                  </div>

                  {/* Financial Metrics Row */}
                  <div className="grid grid-cols-3 gap-2.5 rounded-xl bg-slate-50/90 dark:bg-[#050B18]/75 border border-slate-200/80 dark:border-white/10 p-3 text-xs">
                    <div>
                      <p className="text-slate-600 dark:text-[#CBD5E1]">Allocated</p>
                      <p className="font-mono font-bold tabular-nums text-sm text-[#050B18] dark:text-white mt-0.5">
                        {formatPKR(allocated)}
                      </p>
                    </div>
                    <div>
                      <p className="text-slate-600 dark:text-[#CBD5E1]">Spent</p>
                      <p className="font-mono font-bold tabular-nums text-sm text-[#050B18] dark:text-white mt-0.5">
                        {formatPKR(spent)}
                      </p>
                    </div>
                    <div>
                      <p className="text-slate-600 dark:text-[#CBD5E1]">
                        {diff >= 0 ? 'Net Savings' : 'Deficit'}
                      </p>
                      <p
                        className={`font-mono font-bold tabular-nums text-sm mt-0.5 ${
                          diff >= 0
                            ? 'text-emerald-600 dark:text-emerald-400'
                            : 'text-[#E11D48] dark:text-[#FB7185]'
                        }`}
                      >
                        {diff >= 0 ? `+${formatPKR(diff)}` : `-${formatPKR(diff)}`}
                      </p>
                    </div>
                  </div>

                  {/* Utilization Bar */}
                  <div className="space-y-1">
                    <div className="flex items-center justify-between text-[13px] font-medium text-slate-700 dark:text-[#E2E8F0] font-mono">
                      <span>Budget Utilization</span>
                      <span>{utilPct}%</span>
                    </div>
                    <div className="w-full h-2 rounded-full bg-slate-200 dark:bg-white/10 overflow-hidden">
                      <div
                        style={{ width: `${utilPct}%` }}
                        className={`h-full rounded-full transition-all ${
                          diff < 0 ? 'bg-[#E11D48]' : 'bg-[#E5C67E]'
                        }`}
                      />
                    </div>
                  </div>

                  {budget?.breakdownNotes && (
                    <div className="text-xs text-slate-700 dark:text-[#CBD5E1] bg-slate-50/70 dark:bg-white/[0.03] rounded-xl p-3 border border-slate-200/70 dark:border-white/8">
                      <p className="font-semibold text-[#050B18] dark:text-white mb-0.5">
                        Executive Ledger Breakdown:
                      </p>
                      <p className="whitespace-pre-wrap leading-relaxed">{budget.breakdownNotes}</p>
                    </div>
                  )}

                  {(budget?.receiptUrl || budget?.receiptName) && (
                    <div className="text-xs rounded-xl px-3 py-2 border border-slate-200 dark:border-white/12 bg-white/70 dark:bg-white/[0.03] flex flex-wrap items-center justify-between gap-2">
                      <span className="font-semibold text-[#050B18] dark:text-white">
                        Receipt / Invoice: {budget.receiptName || 'Attached Document'}
                      </span>
                      {budget.receiptUrl && (
                        <a
                          href={budget.receiptUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1 font-bold text-blue-700 dark:text-blue-300 hover:underline"
                        >
                          View Receipt
                          <ExternalLink className="w-3 h-3" />
                        </a>
                      )}
                    </div>
                  )}

                  {budget?.supervisorComment && (
                    <div className="text-xs rounded-xl p-3 border border-[#E5C67E]/35 bg-[#E5C67E]/10 space-y-1">
                      <p className="font-semibold text-[#9A6B16] dark:text-[#E5C67E] inline-flex items-center gap-1.5">
                        <MessageSquare className="w-3.5 h-3.5" />
                        Approval Remarks ({budget.auditedByName || 'Executive Approver'})
                      </p>
                      <p className="text-slate-700 dark:text-white/90 leading-relaxed">
                        {budget.supervisorComment}
                      </p>
                      {budget.auditedAt && (
                        <p className="font-mono text-[13px] font-medium text-slate-700 dark:text-[#E2E8F0]">
                          Reviewed: {budget.auditedAt}
                        </p>
                      )}
                    </div>
                  )}
                </div>

                {/* Role-Separated Action Bar */}
                <div className="flex flex-wrap items-center justify-end gap-2 pt-3 border-t border-slate-200/80 dark:border-white/10">
                  {canEditLedger && (
                    <button
                      type="button"
                      onClick={() => setEditingLedgerEvent(event)}
                      className="min-h-[40px] inline-flex items-center gap-1.5 rounded-xl bg-[#050B18] dark:bg-white text-white dark:text-[#050B18] px-4 text-xs font-semibold hover:opacity-90 transition-opacity"
                    >
                      <Edit3 className="w-3.5 h-3.5" />
                      {budget ? 'Edit Ledger & Receipt' : 'Add Event Budget'}
                    </button>
                  )}

                  {isFinanceApprover ? (
                    <button
                      type="button"
                      onClick={() => setAuditingEvent(event)}
                      className="min-h-[40px] inline-flex items-center gap-1.5 rounded-xl bg-[#E5C67E] text-[#050B18] px-4 text-xs font-bold hover:bg-[#D4AF37] transition-colors"
                    >
                      <ClipboardCheck className="w-4 h-4" />
                      Approve / Revise
                    </button>
                  ) : (
                    <span className="text-[13px] font-medium text-slate-700 dark:text-[#E2E8F0] inline-flex items-center gap-1.5">
                      <ShieldCheck className="w-4 h-4 text-[#E5C67E]" />
                      President, Supervisor or Super Admin approves
                    </span>
                  )}
                </div>
              </article>
            );
          })}
        </div>
      </div>

      {/* Editable UAJK Emergency Campus Helpline (President, Vice President & Supervisor ONLY) */}
      {isAdmin && (
      <form
        onSubmit={handleSaveHelpline}
        className="glass-executive rounded-3xl p-6 sm:p-7 space-y-5"
      >
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-start gap-3">
            <div className="w-10 h-10 rounded-xl bg-[#E11D48]/15 border border-[#E11D48]/35 text-[#E11D48] dark:text-[#FB7185] flex items-center justify-center shrink-0">
              <Phone className="w-5 h-5" />
            </div>
            <div>
              <h2 className="font-display text-lg sm:text-xl font-bold text-[#050B18] dark:text-white">
                Manage UAJK Emergency Campus Helpline
              </h2>
              <p className="text-xs text-slate-700 dark:text-[#CBD5E1] mt-0.5">
                Editable exclusively by the President, Vice President, and Supervisor. Changes sync immediately to all students in the Society Directory.
              </p>
            </div>
          </div>
          {helpline.updatedByRole && (
            <span className="text-[13px] font-mono font-semibold text-[#9A6B16] dark:text-[#E5C67E] whitespace-nowrap">
              Last updated by {helpline.updatedByRole}
            </span>
          )}
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-3.5">
          <div>
            <label className="block text-xs font-semibold text-slate-700 dark:text-[#CBD5E1] mb-1">
              Campus Security Number
            </label>
            <input
              type="text"
              required
              minLength={3}
              maxLength={40}
              value={campusSecurity}
              onChange={(e) => setCampusSecurity(e.target.value)}
              className="w-full min-h-[42px] rounded-xl bg-white dark:bg-[#050B18]/85 border border-slate-300 dark:border-white/15 px-3.5 font-mono text-sm text-[#050B18] dark:text-white focus:outline-none focus:ring-2 focus:ring-[#E5C67E]"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 dark:text-[#CBD5E1] mb-1">
              Medical Center Number
            </label>
            <input
              type="text"
              required
              minLength={3}
              maxLength={40}
              value={medicalCenter}
              onChange={(e) => setMedicalCenter(e.target.value)}
              className="w-full min-h-[42px] rounded-xl bg-white dark:bg-[#050B18]/85 border border-slate-300 dark:border-white/15 px-3.5 font-mono text-sm text-[#050B18] dark:text-white focus:outline-none focus:ring-2 focus:ring-[#E5C67E]"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 dark:text-[#CBD5E1] mb-1">
              Departmental Help Desk Label
            </label>
            <input
              type="text"
              required
              minLength={3}
              maxLength={140}
              value={departmentDesk}
              onChange={(e) => setDepartmentDesk(e.target.value)}
              className="w-full min-h-[42px] rounded-xl bg-white dark:bg-[#050B18]/85 border border-slate-300 dark:border-white/15 px-3.5 text-sm text-[#050B18] dark:text-white focus:outline-none focus:ring-2 focus:ring-[#E5C67E]"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 dark:text-[#CBD5E1] mb-1">
              Additional Emergency Line Label (Optional)
            </label>
            <input
              type="text"
              maxLength={80}
              value={additionalLabel}
              onChange={(e) => setAdditionalLabel(e.target.value)}
              placeholder="e.g., Proctor Office / Transport Desk"
              className="w-full min-h-[42px] rounded-xl bg-white dark:bg-[#050B18]/85 border border-slate-300 dark:border-white/15 px-3.5 text-sm text-[#050B18] dark:text-white placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-[#E5C67E]"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 dark:text-[#CBD5E1] mb-1">
              Additional Emergency Number (Optional)
            </label>
            <input
              type="text"
              maxLength={40}
              value={additionalNumber}
              onChange={(e) => setAdditionalNumber(e.target.value)}
              placeholder="e.g., +92-5822-XXXXXX"
              className="w-full min-h-[42px] rounded-xl bg-white dark:bg-[#050B18]/85 border border-slate-300 dark:border-white/15 px-3.5 font-mono text-sm text-[#050B18] dark:text-white placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-[#E5C67E]"
            />
          </div>

          <div className="flex items-end">
            <button
              type="submit"
              disabled={savingHelpline}
              className="w-full min-h-[42px] inline-flex items-center justify-center gap-2 rounded-xl bg-[#E11D48] text-white px-5 text-xs font-semibold hover:bg-[#BE123C] disabled:opacity-50 transition-colors"
            >
              <Save className="w-4 h-4" />
              {savingHelpline ? 'Saving Helpline...' : 'Save Campus Helpline'}
            </button>
          </div>
        </div>
      </form>
      )}

      {/* Executive & Finance Team Ledger Editor Modal */}
      {canEditLedger && editingLedgerEvent && (
        <BudgetLedgerModal
          event={editingLedgerEvent}
          existing={executiveBudgets[editingLedgerEvent.id] ?? null}
          onClose={() => setEditingLedgerEvent(null)}
          onSave={async (payload) => {
            const res = await saveExecutiveBudgetAdmin(payload);
            if (res.ok) setEditingLedgerEvent(null);
            return res;
          }}
        />
      )}

      {/* Executive Finance Approval Modal (President, Faculty Supervisor & Super Admin) */}
      {isFinanceApprover && auditingEvent && (
        <SupervisorAuditModal
          event={auditingEvent}
          existing={executiveBudgets[auditingEvent.id] ?? null}
          approverLabel={activeRoleTitle}
          onClose={() => setAuditingEvent(null)}
          onSubmit={async (payload) => {
            const res = await submitSupervisorAuditAdmin(payload);
            if (res.ok) setAuditingEvent(null);
            return res;
          }}
        />
      )}
    </section>
  );
};

interface LedgerModalProps {
  event: SocietyEvent;
  existing: ExecutiveBudget | null;
  onClose: () => void;
  onSave: (payload: {
    eventId: string;
    eventTitle: string;
    allocatedAmount: number;
    actualExpenditure: number;
    breakdownNotes: string;
    receiptUrl?: string;
    receiptName?: string;
  }) => Promise<{ ok: boolean; error?: string }>;
}

const BudgetLedgerModal: React.FC<LedgerModalProps> = ({ event, existing, onClose, onSave }) => {
  const [allocated, setAllocated] = useState(String(existing?.allocatedAmount ?? 0));
  const [spent, setSpent] = useState(String(existing?.actualExpenditure ?? 0));
  const [notes, setNotes] = useState(existing?.breakdownNotes ?? '');
  const [receiptUrl, setReceiptUrl] = useState(existing?.receiptUrl ?? '');
  const [receiptName, setReceiptName] = useState(existing?.receiptName ?? '');
  const [uploadingReceipt, setUploadingReceipt] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const allocNum = Math.max(0, Number(allocated) || 0);
  const spentNum = Math.max(0, Number(spent) || 0);
  const net = allocNum - spentNum;

  const handleReceiptUpload = async (file: File | undefined) => {
    if (!file) return;
    setErrorMsg(null);
    setReceiptName(file.name.slice(0, 140));
    setUploadingReceipt(true);
    try {
      const safeName = file.name.replace(/[^a-zA-Z0-9._-]/g, '_');
      const path = `receipts/${event.id}/${Date.now()}-${safeName}`;
      const task = uploadBytesResumable(storageRef(storage, path), file);
      await new Promise<void>((resolve, reject) => {
        task.on('state_changed', undefined, reject, () => resolve());
      });
      const url = await getDownloadURL(task.snapshot.ref);
      setReceiptUrl(url);
    } catch {
      setErrorMsg(
        'Receipt upload to cloud storage was blocked. You can still paste a Google Drive / PDF link below or configure Firebase Storage rules.'
      );
    } finally {
      setUploadingReceipt(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setSaving(true);
    try {
      const res = await onSave({
        eventId: event.id,
        eventTitle: event.title,
        allocatedAmount: allocNum,
        actualExpenditure: spentNum,
        breakdownNotes: notes,
        receiptUrl,
        receiptName,
      });
      if (!res.ok) {
        setErrorMsg(res.error || 'Could not save ledger. Please try again.');
      }
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm p-4 overflow-y-auto">
      <form
        onSubmit={handleSubmit}
        className="w-full max-w-lg rounded-3xl bg-white dark:bg-[#0A1326] border border-slate-200 dark:border-[#E5C67E]/35 p-6 shadow-2xl space-y-4 my-auto"
      >
        <div className="flex items-start justify-between gap-3">
          <div>
            <p className="text-xs font-semibold text-[#9A6B16] dark:text-[#E5C67E] inline-flex items-center gap-1">
              <DollarSign className="w-3.5 h-3.5" />
              Executive Financial Ledger
            </p>
            <h3 className="text-lg font-bold text-[#050B18] dark:text-white mt-0.5">
              {event.title}
            </h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="min-h-[40px] min-w-[40px] inline-flex items-center justify-center rounded-xl text-slate-600 dark:text-[#CBD5E1] hover:bg-slate-100 dark:hover:bg-white/10"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <label className="block text-xs font-semibold text-slate-700 dark:text-[#CBD5E1] mb-1">
              Allocated Budget (PKR)
            </label>
            <input
              type="number"
              min={0}
              required
              value={allocated}
              onChange={(e) => setAllocated(e.target.value)}
              className="w-full min-h-[44px] rounded-xl bg-slate-50 dark:bg-[#050B18] border border-slate-300 dark:border-white/15 px-3.5 font-mono text-sm text-[#050B18] dark:text-white"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700 dark:text-[#CBD5E1] mb-1">
              Actual Expenditure (PKR)
            </label>
            <input
              type="number"
              min={0}
              required
              value={spent}
              onChange={(e) => setSpent(e.target.value)}
              className="w-full min-h-[44px] rounded-xl bg-slate-50 dark:bg-[#050B18] border border-slate-300 dark:border-white/15 px-3.5 font-mono text-sm text-[#050B18] dark:text-white"
            />
          </div>
        </div>

        <div className="rounded-xl bg-slate-50 dark:bg-[#050B18]/80 border border-slate-200 dark:border-white/10 p-3 flex items-center justify-between text-xs font-mono">
          <span className="text-slate-600 dark:text-[#CBD5E1]">
            Projected {net >= 0 ? 'Net Savings' : 'Financial Deficit'}:
          </span>
          <span
            className={`font-bold text-sm ${
              net >= 0 ? 'text-emerald-600 dark:text-emerald-400' : 'text-[#E11D48] dark:text-[#FB7185]'
            }`}
          >
            {net >= 0 ? `+${formatPKR(net)}` : `-${formatPKR(net)}`}
          </span>
        </div>

        {errorMsg && (
          <div className="rounded-xl border border-rose-500/40 bg-rose-500/10 px-3 py-2 text-xs font-semibold text-rose-700 dark:text-rose-300">
            {errorMsg}
          </div>
        )}

        <div>
          <label className="block text-xs font-semibold text-slate-700 dark:text-[#CBD5E1] mb-1">
            Itemized Breakdown &amp; Receipt Notes
          </label>
          <textarea
            rows={3}
            maxLength={1500}
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            placeholder="e.g., Sound & Stage: PKR 12,000 | Shields & Certificates: PKR 8,500 | Refreshments: PKR 14,000"
            className="w-full rounded-xl bg-slate-50 dark:bg-[#050B18] border border-slate-300 dark:border-white/15 p-3 text-sm text-[#050B18] dark:text-white placeholder:text-slate-400"
          />
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <label className="block text-xs font-semibold text-slate-700 dark:text-[#CBD5E1] mb-1">
              Receipt / Invoice Name
            </label>
            <input
              type="text"
              maxLength={140}
              value={receiptName}
              onChange={(e) => setReceiptName(e.target.value)}
              placeholder="e.g., Stage-Invoice-04.pdf"
              className="w-full min-h-[42px] rounded-xl bg-slate-50 dark:bg-[#050B18] border border-slate-300 dark:border-white/15 px-3 text-xs text-[#050B18] dark:text-white"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700 dark:text-[#CBD5E1] mb-1">
              Upload Receipt (Optional)
            </label>
            <label className="min-h-[42px] w-full inline-flex items-center justify-center gap-1.5 rounded-xl border border-dashed border-[#E5C67E]/60 bg-[#E5C67E]/10 px-3 text-xs font-bold text-[#7A540E] dark:text-[#E5C67E] cursor-pointer hover:bg-[#E5C67E]/20">
              <Upload className="w-3.5 h-3.5" />
              {uploadingReceipt ? 'Uploading...' : 'Attach Image/PDF'}
              <input
                type="file"
                accept="image/*,application/pdf"
                className="sr-only"
                disabled={uploadingReceipt}
                onChange={(e) => void handleReceiptUpload(e.target.files?.[0])}
              />
            </label>
          </div>
        </div>

        <div>
          <label className="block text-xs font-semibold text-slate-700 dark:text-[#CBD5E1] mb-1">
            Receipt / Drive URL (auto-filled on upload or paste link)
          </label>
          <input
            type="url"
            maxLength={1000}
            value={receiptUrl}
            onChange={(e) => setReceiptUrl(e.target.value)}
            placeholder="https://..."
            className="w-full min-h-[42px] rounded-xl bg-slate-50 dark:bg-[#050B18] border border-slate-300 dark:border-white/15 px-3 text-xs text-[#050B18] dark:text-white"
          />
        </div>

        <p className="text-[13px] font-medium text-slate-700 dark:text-[#E2E8F0] inline-flex items-center gap-1.5">
          <AlertCircle className="w-4 h-4 text-[#E5C67E] shrink-0" />
          Saving queues this event ledger for approval by the President, Faculty Supervisor, or Super Admin.
        </p>

        <div className="flex items-center justify-end gap-2 pt-2">
          <button
            type="button"
            onClick={onClose}
            className="min-h-[44px] px-4 rounded-xl text-sm font-medium text-slate-700 dark:text-[#CBD5E1] hover:bg-slate-100 dark:hover:bg-white/10"
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={saving}
            className="min-h-[44px] px-5 rounded-xl bg-[#050B18] dark:bg-[#E5C67E] text-white dark:text-[#050B18] text-sm font-bold hover:opacity-90 disabled:opacity-50"
          >
            {saving ? 'Saving Ledger...' : 'Save & Submit for Audit'}
          </button>
        </div>
      </form>
    </div>
  );
};

interface SupervisorAuditModalProps {
  event: SocietyEvent;
  existing: ExecutiveBudget | null;
  approverLabel: string;
  onClose: () => void;
  onSubmit: (payload: {
    eventId: string;
    eventTitle: string;
    auditStatus: Extract<BudgetAuditStatus, 'approved' | 'revision_requested'>;
    supervisorComment: string;
  }) => Promise<{ ok: boolean; error?: string }>;
}

const SupervisorAuditModal: React.FC<SupervisorAuditModalProps> = ({
  event,
  existing,
  approverLabel,
  onClose,
  onSubmit,
}) => {
  const [comment, setComment] = useState(existing?.supervisorComment ?? '');
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const allocated = existing?.allocatedAmount ?? 0;
  const spent = existing?.actualExpenditure ?? 0;
  const net = allocated - spent;

  const handleAction = async (status: Extract<BudgetAuditStatus, 'approved' | 'revision_requested'>) => {
    setErrorMsg(null);
    setSubmitting(true);
    try {
      const res = await onSubmit({
        eventId: event.id,
        eventTitle: event.title,
        auditStatus: status,
        supervisorComment: comment,
      });
      if (!res.ok) {
        setErrorMsg(res.error || 'Could not record decision.');
      }
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm p-4 overflow-y-auto">
      <div className="w-full max-w-lg rounded-3xl bg-white dark:bg-[#0A1326] border border-[#E5C67E]/45 p-6 shadow-2xl space-y-5 my-auto">
        <div className="flex items-start justify-between gap-3">
          <div>
            <p className="text-xs font-semibold text-[#9A6B16] dark:text-[#E5C67E] inline-flex items-center gap-1.5">
              <ClipboardCheck className="w-3.5 h-3.5" />
              Executive Finance Approval ({approverLabel})
            </p>
            <h3 className="text-lg font-bold text-[#050B18] dark:text-white mt-0.5">
              {event.title}
            </h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="min-h-[40px] min-w-[40px] inline-flex items-center justify-center rounded-xl text-slate-600 dark:text-[#CBD5E1] hover:bg-slate-100 dark:hover:bg-white/10"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="grid grid-cols-3 gap-2.5 rounded-2xl bg-slate-50 dark:bg-[#050B18] border border-slate-200 dark:border-white/10 p-4 text-xs">
          <div>
            <p className="text-slate-600 dark:text-[#CBD5E1]">Allocated</p>
            <p className="font-mono font-bold text-sm text-[#050B18] dark:text-white mt-0.5">
              {formatPKR(allocated)}
            </p>
          </div>
          <div>
            <p className="text-slate-600 dark:text-[#CBD5E1]">Expenditure</p>
            <p className="font-mono font-bold text-sm text-[#050B18] dark:text-white mt-0.5">
              {formatPKR(spent)}
            </p>
          </div>
          <div>
            <p className="text-slate-600 dark:text-[#CBD5E1]">{net >= 0 ? 'Savings' : 'Deficit'}</p>
            <p
              className={`font-mono font-bold text-sm mt-0.5 ${
                net >= 0 ? 'text-emerald-600 dark:text-emerald-400' : 'text-[#E11D48] dark:text-[#FB7185]'
              }`}
            >
              {net >= 0 ? `+${formatPKR(net)}` : `-${formatPKR(net)}`}
            </p>
          </div>
        </div>

        <div className="rounded-xl bg-slate-50 dark:bg-white/[0.03] border border-slate-200 dark:border-white/10 p-3.5 text-xs space-y-1">
          <p className="font-semibold text-[#050B18] dark:text-white">Executive Breakdown Notes</p>
          <p className="text-slate-700 dark:text-[#CBD5E1] whitespace-pre-wrap leading-relaxed">
            {existing?.breakdownNotes || 'No itemized breakdown notes submitted yet.'}
          </p>
        </div>

        {errorMsg && (
          <div className="rounded-xl border border-rose-500/40 bg-rose-500/10 px-3 py-2 text-xs font-semibold text-rose-700 dark:text-rose-300">
            {errorMsg}
          </div>
        )}

        {(existing?.receiptUrl || existing?.receiptName) && (
          <div className="rounded-xl bg-white/80 dark:bg-white/[0.04] border border-slate-200 dark:border-white/12 p-3 text-xs flex items-center justify-between gap-2">
            <span className="font-semibold text-[#050B18] dark:text-white">
              Attached Receipt: {existing.receiptName || 'Document'}
            </span>
            {existing.receiptUrl && (
              <a
                href={existing.receiptUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 font-bold text-blue-700 dark:text-blue-300 hover:underline"
              >
                Open Receipt
                <ExternalLink className="w-3 h-3" />
              </a>
            )}
          </div>
        )}

        <div>
          <label className="block text-xs font-semibold text-slate-700 dark:text-[#CBD5E1] mb-1.5">
            Official Approval / Revision Remarks
          </label>
          <textarea
            rows={3}
            maxLength={1000}
            value={comment}
            onChange={(e) => setComment(e.target.value)}
            placeholder="Record approval remarks, invoice verification notes, or requested budget adjustments..."
            className="w-full rounded-xl bg-slate-50 dark:bg-[#050B18] border border-slate-300 dark:border-[#E5C67E]/30 p-3 text-sm text-[#050B18] dark:text-white placeholder:text-slate-400"
          />
        </div>

        <div className="flex flex-wrap items-center justify-end gap-2 pt-2">
          <button
            type="button"
            disabled={submitting}
            onClick={() => void handleAction('revision_requested')}
            className="min-h-[44px] inline-flex items-center gap-1.5 px-4 rounded-xl bg-[#E11D48]/15 border border-[#E11D48]/40 text-[#E11D48] dark:text-[#FB7185] text-xs font-semibold hover:bg-[#E11D48]/25 disabled:opacity-50"
          >
            <ShieldAlert className="w-4 h-4" />
            Request Revision
          </button>
          <button
            type="button"
            disabled={submitting}
            onClick={() => void handleAction('approved')}
            className="min-h-[44px] inline-flex items-center gap-1.5 px-5 rounded-xl bg-emerald-600 text-white text-xs font-semibold hover:bg-emerald-700 disabled:opacity-50"
          >
            <CheckCircle2 className="w-4 h-4" />
            {submitting ? 'Submitting...' : 'Officially Approve Budget'}
          </button>
        </div>
      </div>
    </div>
  );
};
