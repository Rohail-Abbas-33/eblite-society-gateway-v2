import React, { useMemo, useState } from 'react';
import {
  Briefcase,
  CheckCircle2,
  ClipboardCheck,
  Clock,
  ExternalLink,
  FileText,
  Film,
  Image as ImageIcon,
  Layers,
  Lock,
  Plus,
  Send,
  ShieldCheck,
  Trash2,
  Users,
  Wallet,
  X,
} from 'lucide-react';
import { useGateway } from '../context/GatewayContext';
import { DIRECTORY_SLOTS } from '../data/societyData';
import type {
  WorkspaceItem,
  WorkspaceItemStatus,
  WorkspaceItemType,
  WorkspaceWing,
} from '../types';

const WING_META: Record<
  WorkspaceWing,
  {
    label: string;
    short: string;
    subtitle: string;
    icon: React.ComponentType<{ className?: string }>;
    types: Array<{ id: WorkspaceItemType; label: string }>;
    defaultType: WorkspaceItemType;
  }
> = {
  Finance: {
    label: 'Finance Team',
    short: 'Finance',
    subtitle: 'Draft expenses, attach receipts/invoices, and submit for executive approval.',
    icon: Wallet,
    types: [{ id: 'expense_draft', label: 'Expense Draft / Receipt' }],
    defaultType: 'expense_draft',
  },
  Secretariat: {
    label: 'General Secretaries',
    short: 'Secretariat',
    subtitle: 'Event drafts, official circulars, meeting minutes, and attendance snapshots.',
    icon: FileText,
    types: [
      { id: 'event_draft', label: 'Event Draft' },
      { id: 'circular', label: 'Circular / Announcement' },
      { id: 'minutes', label: 'Meeting Minutes' },
    ],
    defaultType: 'event_draft',
  },
  JuniorCore: {
    label: 'Junior Core',
    short: 'Junior Core',
    subtitle: 'Create and manage posters, reels, and study note drafts ready for publishing.',
    icon: ImageIcon,
    types: [
      { id: 'poster_draft', label: 'Poster Draft' },
      { id: 'reel_draft', label: 'Reel / Video Draft' },
      { id: 'note_draft', label: 'Study Note Draft' },
    ],
    defaultType: 'poster_draft',
  },
  Production: {
    label: 'Team Production House',
    short: 'Production (12)',
    subtitle: 'Stage, AV, lighting & livestream checklists assigned across all 12 production slots.',
    icon: Film,
    types: [{ id: 'production_task', label: 'Production Checklist Task' }],
    defaultType: 'production_task',
  },
};

const STATUS_BADGE: Record<WorkspaceItemStatus, string> = {
  draft: 'bg-slate-200 dark:bg-white/10 text-slate-800 dark:text-[#CBD5E1]',
  todo: 'bg-amber-500/15 text-amber-800 dark:text-amber-300 border border-amber-500/30',
  in_progress: 'bg-blue-500/15 text-blue-800 dark:text-blue-300 border border-blue-500/30',
  submitted: 'bg-[#E5C67E]/25 text-[#7A540E] dark:text-[#E5C67E] border border-[#E5C67E]/40',
  approved: 'bg-emerald-500/15 text-emerald-800 dark:text-emerald-300 border border-emerald-500/30',
  rejected: 'bg-rose-500/15 text-rose-800 dark:text-rose-300 border border-rose-500/30',
  done: 'bg-emerald-500/15 text-emerald-800 dark:text-emerald-300 border border-emerald-500/30',
};

const STATUS_LABEL: Record<WorkspaceItemStatus, string> = {
  draft: 'Draft',
  todo: 'To Do',
  in_progress: 'In Progress',
  submitted: 'Submitted',
  approved: 'Approved',
  rejected: 'Needs Revision',
  done: 'Done',
};

export const RoleWorkspacePanel: React.FC<{
  onOpenBudget?: () => void;
}> = ({ onOpenBudget }) => {
  const {
    user,
    isAdmin,
    isAdminOrMentor,
    isFinanceMember,
    myActiveWing,
    myDirectoryRole,
    directoryAppointments,
    workspaceItems,
    events,
    eventCounts,
    allRegistrations,
    createWorkspaceItem,
    updateWorkspaceItem,
    deleteWorkspaceItem,
    openAuthModal,
  } = useGateway();

  const productionSlots = useMemo(
    () => DIRECTORY_SLOTS.filter((s) => s.group === 'Production'),
    []
  );

  // Check if user holds a slot in directoryAppointments without a synced directoryRoles doc
  const legacySlot = useMemo(() => {
    if (!user) return null;
    return DIRECTORY_SLOTS.find(
      (s) =>
        directoryAppointments[s.slotId]?.userId === user.uid &&
        (s.group === 'Finance' ||
          s.group === 'Secretariat' ||
          s.group === 'JuniorCore' ||
          s.group === 'Production')
    );
  }, [user, directoryAppointments]);

  const availableWings: WorkspaceWing[] = useMemo(() => {
    if (isAdminOrMentor) return ['Finance', 'Secretariat', 'JuniorCore', 'Production'];
    if (myActiveWing) return [myActiveWing];
    return [];
  }, [isAdminOrMentor, myActiveWing]);

  const [selectedWing, setSelectedWing] = useState<WorkspaceWing>(
    availableWings[0] || 'Finance'
  );
  const activeWing: WorkspaceWing = availableWings.includes(selectedWing)
    ? selectedWing
    : availableWings[0] || 'Finance';

  const [showForm, setShowForm] = useState(false);
  const [editingItem, setEditingItem] = useState<WorkspaceItem | null>(null);
  const [itemType, setItemType] = useState<WorkspaceItemType>(
    WING_META[activeWing].defaultType
  );
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [linkUrl, setLinkUrl] = useState('');
  const [amount, setAmount] = useState('');
  const [receiptName, setReceiptName] = useState('');
  const [assignedSlotId, setAssignedSlotId] = useState('');
  const [formError, setFormError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState<WorkspaceItem | null>(null);

  const canCreateInActiveWing = isAdmin || myActiveWing === activeWing;

  const wingItems = useMemo(
    () => workspaceItems.filter((item) => item.wing === activeWing),
    [workspaceItems, activeWing]
  );

  const resetForm = (wing: WorkspaceWing = activeWing) => {
    setEditingItem(null);
    setItemType(WING_META[wing].defaultType);
    setTitle('');
    setDescription('');
    setLinkUrl('');
    setAmount('');
    setReceiptName('');
    setAssignedSlotId(
      wing === 'Production' ? myDirectoryRole?.slotId || 'prod-1' : myDirectoryRole?.slotId || ''
    );
    setFormError(null);
  };

  const openNewForm = () => {
    resetForm(activeWing);
    setShowForm(true);
  };

  const openEditForm = (item: WorkspaceItem) => {
    setEditingItem(item);
    setItemType(item.itemType);
    setTitle(item.title);
    setDescription(item.description);
    setLinkUrl(item.linkUrl || '');
    setAmount(typeof item.amount === 'number' ? String(item.amount) : '');
    setReceiptName(item.receiptName || '');
    setAssignedSlotId(item.assignedSlotId || '');
    setFormError(null);
    setShowForm(true);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);
    if (title.trim().length < 2) {
      setFormError('Please enter a title with at least 2 characters.');
      return;
    }
    setSaving(true);
    try {
      if (editingItem) {
        const res = await updateWorkspaceItem(editingItem, {
          title,
          description,
          linkUrl,
          amount: activeWing === 'Finance' && amount !== '' ? Number(amount) || 0 : undefined,
          receiptName: activeWing === 'Finance' ? receiptName : undefined,
          assignedSlotId,
        });
        if (!res.ok) {
          setFormError(res.error || 'Failed to update item.');
          return;
        }
      } else {
        const res = await createWorkspaceItem({
          wing: activeWing,
          itemType,
          title,
          description,
          linkUrl,
          amount: activeWing === 'Finance' && amount !== '' ? Number(amount) || 0 : undefined,
          receiptName: activeWing === 'Finance' ? receiptName : undefined,
          assignedSlotId,
          status: activeWing === 'Production' ? 'todo' : 'draft',
          visibility: activeWing === 'Finance' ? 'executive' : 'public',
        });
        if (!res.ok) {
          setFormError(res.error || 'Failed to save item.');
          return;
        }
      }
      setShowForm(false);
      resetForm(activeWing);
    } finally {
      setSaving(false);
    }
  };

  if (!user) {
    return (
      <div className="glass-panel rounded-3xl p-6 sm:p-8 text-center space-y-3">
        <Lock className="w-8 h-8 mx-auto text-[#9A7426] dark:text-[#E5C67E]" />
        <h3 className="text-lg font-bold text-[#050B18] dark:text-white">
          Role-Based Organizer Workspaces
        </h3>
        <p className="text-sm text-slate-600 dark:text-[#CBD5E1] max-w-xl mx-auto">
          Sign in to access your assigned wing workspace (Finance Team, General Secretaries, Junior Core, or Team Production House).
        </p>
        <button
          type="button"
          onClick={() => openAuthModal('signin')}
          className="min-h-[44px] px-5 rounded-xl bg-[#050B18] dark:bg-white text-white dark:text-[#050B18] text-sm font-bold"
        >
          Sign In to Continue
        </button>
      </div>
    );
  }

  // Regular student / non-organizer view
  if (availableWings.length === 0) {
    return (
      <div className="glass-panel rounded-3xl p-6 sm:p-7 space-y-4">
        <div className="flex items-start justify-between gap-3">
          <div>
            <p className="text-xs font-semibold text-[#9A7426] dark:text-[#E5C67E] inline-flex items-center gap-1.5">
              <Users className="w-3.5 h-3.5" />
              Student Member Access
            </p>
            <h3 className="text-xl font-display font-bold text-[#050B18] dark:text-white mt-1">
              Your Active Society Capabilities
            </h3>
            <p className="text-sm text-slate-600 dark:text-[#CBD5E1] mt-1">
              Regular members can vote in polls, RSVP &amp; check in with VIP QR passes, manage their 3D Digital ID &amp; 8-semester GPA ledger, send anonymous feedback, and upload their avatar.
            </p>
          </div>
        </div>

        {legacySlot && (
          <div className="rounded-2xl border border-amber-500/40 bg-amber-500/10 p-4 text-sm text-amber-900 dark:text-amber-200">
            <strong>Workspace Sync Required:</strong> You are listed as{' '}
            <span className="font-bold">{legacySlot.roleTitle}</span> ({legacySlot.group}). Ask the President or Super Admin to remove and re-assign your slot once in the Directory so your new cloud workspace permissions activate.
          </div>
        )}

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 text-xs">
          {[
            { title: 'Live Polls', desc: 'Cast verified ballots on active society polls.' },
            { title: 'Events & QR Passes', desc: 'RSVP, check in at venues & unlock E-Certificates.' },
            { title: '3D ID & GPA Ledger', desc: 'Track your 8-semester CGPA and custom avatar.' },
            { title: 'Feedback & Memories', desc: 'Share event media and anonymous suggestions.' },
          ].map((card) => (
            <div
              key={card.title}
              className="rounded-2xl border border-slate-200 dark:border-white/12 bg-white/75 dark:bg-[#050B18]/60 p-4 space-y-1"
            >
              <p className="font-bold text-[#050B18] dark:text-white">{card.title}</p>
              <p className="text-slate-600 dark:text-[#CBD5E1]">{card.desc}</p>
            </div>
          ))}
        </div>
      </div>
    );
  }

  const meta = WING_META[activeWing];
  const WingIcon = meta.icon;

  return (
    <div className="glass-panel rounded-3xl p-5 sm:p-6 space-y-5">
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div>
          <p className="text-xs font-semibold text-[#9A7426] dark:text-[#E5C67E] inline-flex items-center gap-1.5">
            <Briefcase className="w-3.5 h-3.5" />
            Role-Based Action Workspace
          </p>
          <h3 className="text-xl sm:text-2xl font-display font-bold text-[#050B18] dark:text-white mt-0.5 flex items-center gap-2">
            <WingIcon className="w-5 h-5 text-[#9A7426] dark:text-[#E5C67E]" />
            {meta.label}
          </h3>
          <p className="text-xs sm:text-sm text-slate-600 dark:text-[#CBD5E1] mt-0.5">
            {meta.subtitle}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {activeWing === 'Finance' && (isAdmin || isFinanceMember) && onOpenBudget && (
            <button
              type="button"
              onClick={onOpenBudget}
              className="min-h-[42px] inline-flex items-center gap-1.5 px-4 rounded-xl border border-[#E5C67E]/45 bg-[#E5C67E]/15 text-xs font-bold text-[#7A540E] dark:text-[#E5C67E] hover:bg-[#E5C67E]/25"
            >
              <Wallet className="w-4 h-4" />
              Open Full Budget Hub
            </button>
          )}
          {canCreateInActiveWing && (
            <button
              type="button"
              onClick={openNewForm}
              className="min-h-[42px] inline-flex items-center gap-1.5 px-4 rounded-xl bg-[#050B18] dark:bg-white text-white dark:text-[#050B18] text-xs font-bold hover:opacity-90"
            >
              <Plus className="w-4 h-4" />
              Add {meta.short} Item
            </button>
          )}
        </div>
      </div>

      {/* Wing Switcher (visible when Executive / Mentor has access to all 4 wings) */}
      {availableWings.length > 1 && (
        <div className="flex flex-wrap gap-1.5 p-1 rounded-2xl bg-slate-100/90 dark:bg-white/5 border border-slate-200 dark:border-white/12">
          {availableWings.map((w) => {
            const WIcon = WING_META[w].icon;
            const count = workspaceItems.filter((i) => i.wing === w).length;
            const active = activeWing === w;
            return (
              <button
                key={w}
                type="button"
                onClick={() => {
                  setSelectedWing(w);
                  setShowForm(false);
                  resetForm(w);
                }}
                className={`min-h-[40px] flex-1 min-w-[130px] inline-flex items-center justify-center gap-1.5 px-3 rounded-xl text-xs font-bold transition-colors ${
                  active
                    ? 'bg-white dark:bg-white/15 text-[#050B18] dark:text-white border border-slate-200 dark:border-[#E5C67E]/35 shadow-sm'
                    : 'text-slate-700 dark:text-[#CBD5E1] hover:text-[#050B18] dark:hover:text-white'
                }`}
              >
                <WIcon className="w-3.5 h-3.5" />
                {WING_META[w].short}
                <span className="font-mono text-[11px] opacity-75">({count})</span>
              </button>
            );
          })}
        </div>
      )}

      {/* Role-Specific Note */}
      {activeWing === 'Finance' && !isAdmin && (
        <div className="rounded-2xl border border-[#E5C67E]/35 bg-[#E5C67E]/10 px-4 py-3 text-xs text-[#050B18] dark:text-[#F1F5F9]">
          <strong>Finance Team Authority:</strong> You can draft expenses, attach receipt/invoice links, and submit entries for review. Final approval or rejection stays exclusively with the <strong>President, Faculty Supervisor, or Super Admin</strong>.
        </div>
      )}

      {/* Create / Edit Form */}
      {showForm && (
        <form
          onSubmit={handleSubmit}
          className="rounded-2xl border border-[#E5C67E]/40 bg-white/90 dark:bg-[#050B18]/85 p-4 sm:p-5 space-y-4"
        >
          <div className="flex items-center justify-between gap-2">
            <h4 className="text-sm font-bold text-[#050B18] dark:text-white">
              {editingItem ? `Edit: ${editingItem.title}` : `New ${meta.label} Entry`}
            </h4>
            <button
              type="button"
              onClick={() => setShowForm(false)}
              className="p-1.5 rounded-lg text-slate-500 hover:bg-slate-200 dark:hover:bg-white/10"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          {formError && (
            <div className="rounded-xl border border-rose-500/40 bg-rose-500/10 px-3 py-2 text-xs font-semibold text-rose-700 dark:text-rose-300">
              {formError}
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {!editingItem && meta.types.length > 1 && (
              <label className="space-y-1">
                <span className="text-xs font-semibold text-slate-700 dark:text-[#CBD5E1]">
                  Entry Type
                </span>
                <select
                  value={itemType}
                  onChange={(e) => setItemType(e.target.value as WorkspaceItemType)}
                  className="w-full min-h-[42px] rounded-xl border border-slate-300 dark:border-white/15 bg-white dark:bg-[#0A1326] px-3 text-sm text-[#050B18] dark:text-white"
                >
                  {meta.types.map((t) => (
                    <option key={t.id} value={t.id}>
                      {t.label}
                    </option>
                  ))}
                </select>
              </label>
            )}

            <label className={`space-y-1 ${!editingItem && meta.types.length > 1 ? '' : 'sm:col-span-2'}`}>
              <span className="text-xs font-semibold text-slate-700 dark:text-[#CBD5E1]">
                Title *
              </span>
              <input
                type="text"
                required
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder={
                  activeWing === 'Finance'
                    ? 'e.g., Stage Sound Rental Invoice'
                    : activeWing === 'Production'
                      ? 'e.g., Configure Main Auditorium Lighting Rig'
                      : activeWing === 'Secretariat'
                        ? 'e.g., Weekly Core Meeting Minutes'
                        : 'e.g., Annual Tech Seminar Poster v2'
                }
                className="w-full min-h-[42px] rounded-xl border border-slate-300 dark:border-white/15 bg-white dark:bg-[#0A1326] px-3 text-sm text-[#050B18] dark:text-white"
              />
            </label>

            {activeWing === 'Finance' && (
              <>
                <label className="space-y-1">
                  <span className="text-xs font-semibold text-slate-700 dark:text-[#CBD5E1]">
                    Estimated / Spent Amount (PKR)
                  </span>
                  <input
                    type="number"
                    min={0}
                    value={amount}
                    onChange={(e) => setAmount(e.target.value)}
                    placeholder="e.g., 12500"
                    className="w-full min-h-[42px] rounded-xl border border-slate-300 dark:border-white/15 bg-white dark:bg-[#0A1326] px-3 text-sm font-mono text-[#050B18] dark:text-white"
                  />
                </label>
                <label className="space-y-1">
                  <span className="text-xs font-semibold text-slate-700 dark:text-[#CBD5E1]">
                    Receipt / Invoice Reference
                  </span>
                  <input
                    type="text"
                    value={receiptName}
                    onChange={(e) => setReceiptName(e.target.value)}
                    placeholder="e.g., INV-2026-042.pdf"
                    className="w-full min-h-[42px] rounded-xl border border-slate-300 dark:border-white/15 bg-white dark:bg-[#0A1326] px-3 text-sm text-[#050B18] dark:text-white"
                  />
                </label>
              </>
            )}

            {activeWing === 'Production' && (
              <label className="space-y-1 sm:col-span-2">
                <span className="text-xs font-semibold text-slate-700 dark:text-[#CBD5E1]">
                  Assign Production Slot (1–12)
                </span>
                <select
                  value={assignedSlotId}
                  onChange={(e) => setAssignedSlotId(e.target.value)}
                  className="w-full min-h-[42px] rounded-xl border border-slate-300 dark:border-white/15 bg-white dark:bg-[#0A1326] px-3 text-sm text-[#050B18] dark:text-white"
                >
                  {productionSlots.map((slot) => {
                    const holder = directoryAppointments[slot.slotId];
                    return (
                      <option key={slot.slotId} value={slot.slotId}>
                        {slot.roleTitle} — {holder ? holder.studentName : 'Vacant'}
                      </option>
                    );
                  })}
                </select>
              </label>
            )}

            <label className="space-y-1 sm:col-span-2">
              <span className="text-xs font-semibold text-slate-700 dark:text-[#CBD5E1]">
                Notes / Details
              </span>
              <textarea
                rows={3}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Add checklist details, agenda items, design notes, or expense breakdown..."
                className="w-full rounded-xl border border-slate-300 dark:border-white/15 bg-white dark:bg-[#0A1326] px-3 py-2 text-sm text-[#050B18] dark:text-white"
              />
            </label>

            <label className="space-y-1 sm:col-span-2">
              <span className="text-xs font-semibold text-slate-700 dark:text-[#CBD5E1]">
                Attachment / Drive / Receipt / Media URL (optional)
              </span>
              <input
                type="url"
                value={linkUrl}
                onChange={(e) => setLinkUrl(e.target.value)}
                placeholder="https://..."
                className="w-full min-h-[42px] rounded-xl border border-slate-300 dark:border-white/15 bg-white dark:bg-[#0A1326] px-3 text-sm text-[#050B18] dark:text-white"
              />
            </label>
          </div>

          <div className="flex flex-wrap items-center justify-end gap-2">
            <button
              type="button"
              onClick={() => setShowForm(false)}
              className="min-h-[40px] px-4 rounded-xl border border-slate-300 dark:border-white/15 text-xs font-semibold text-[#050B18] dark:text-white"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving}
              className="min-h-[40px] px-5 rounded-xl bg-[#050B18] dark:bg-[#E5C67E] text-white dark:text-[#050B18] text-xs font-bold hover:opacity-90 disabled:opacity-50"
            >
              {saving ? 'Saving...' : editingItem ? 'Save Changes' : 'Save Entry'}
            </button>
          </div>
        </form>
      )}

      {/* Secretariat Live Attendance Snapshot */}
      {activeWing === 'Secretariat' && (
        <div className="rounded-2xl border border-slate-200 dark:border-white/12 bg-white/75 dark:bg-[#050B18]/65 p-4 space-y-2.5">
          <p className="text-xs font-bold text-[#050B18] dark:text-white inline-flex items-center gap-1.5">
            <ClipboardCheck className="w-4 h-4 text-[#9A7426] dark:text-[#E5C67E]" />
            Event Attendance &amp; Registration Summary
          </p>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-slate-200 dark:border-white/12 text-slate-600 dark:text-[#CBD5E1]">
                  <th className="py-2 pr-3 font-semibold">Event</th>
                  <th className="py-2 px-3 font-semibold">Status</th>
                  <th className="py-2 px-3 font-semibold text-right">Registered</th>
                  {isAdminOrMentor && (
                    <th className="py-2 pl-3 font-semibold text-right">Checked In</th>
                  )}
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200/70 dark:divide-white/8">
                {events.slice(0, 6).map((evt) => {
                  const regCount = eventCounts[evt.id] ?? 0;
                  const checkedIn = allRegistrations.filter(
                    (r) => r.eventId === evt.id && r.checkedIn
                  ).length;
                  return (
                    <tr key={evt.id}>
                      <td className="py-2 pr-3 font-semibold text-[#050B18] dark:text-white">
                        {evt.title}
                      </td>
                      <td className="py-2 px-3 capitalize text-slate-600 dark:text-[#CBD5E1]">
                        {evt.status}
                      </td>
                      <td className="py-2 px-3 text-right font-mono font-bold text-[#050B18] dark:text-white">
                        {regCount}
                      </td>
                      {isAdminOrMentor && (
                        <td className="py-2 pl-3 text-right font-mono font-bold text-emerald-700 dark:text-emerald-400">
                          {checkedIn}
                        </td>
                      )}
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Items Feed */}
      {wingItems.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-slate-300 dark:border-white/15 p-8 text-center space-y-1.5">
          <Layers className="w-7 h-7 mx-auto text-[#9A7426] dark:text-[#E5C67E]" />
          <p className="text-sm font-bold text-[#050B18] dark:text-white">
            No {meta.short} items yet
          </p>
          <p className="text-xs text-slate-600 dark:text-[#CBD5E1]">
            Use the &ldquo;Add {meta.short} Item&rdquo; button above to start collaborating with your wing.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
          {wingItems.map((item) => {
            const isAuthor = item.authorUid === user.uid;
            const canEdit =
              isAdmin ||
              isAuthor ||
              item.wing === 'Production' ||
              item.wing === 'Secretariat' ||
              item.wing === 'Finance';
            const canDelete = isAdmin || isAuthor;
            const assignedSlot = item.assignedSlotId
              ? DIRECTORY_SLOTS.find((s) => s.slotId === item.assignedSlotId)
              : null;

            return (
              <article
                key={item.id}
                className="rounded-2xl border border-slate-200 dark:border-white/12 bg-white/85 dark:bg-[#050B18]/70 p-4 flex flex-col gap-3"
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <p className="text-[11px] font-semibold text-[#9A7426] dark:text-[#E5C67E] capitalize">
                      {item.itemType.replace('_', ' ')}
                      {assignedSlot ? ` · ${assignedSlot.roleTitle}` : ''}
                    </p>
                    <h4 className="text-sm sm:text-base font-bold text-[#050B18] dark:text-white mt-0.5 break-words">
                      {item.title}
                    </h4>
                  </div>
                  <span
                    className={`px-2.5 py-1 rounded-full text-[11px] font-bold whitespace-nowrap shrink-0 ${
                      STATUS_BADGE[item.status]
                    }`}
                  >
                    {STATUS_LABEL[item.status]}
                  </span>
                </div>

                {item.description && (
                  <p className="text-xs text-slate-700 dark:text-[#CBD5E1] whitespace-pre-wrap break-words">
                    {item.description}
                  </p>
                )}

                <div className="flex flex-wrap items-center gap-3 text-xs">
                  {typeof item.amount === 'number' && (
                    <span className="font-mono font-bold text-[#050B18] dark:text-[#E5C67E]">
                      PKR {item.amount.toLocaleString()}
                    </span>
                  )}
                  {item.receiptName && (
                    <span className="text-slate-600 dark:text-[#CBD5E1]">
                      Receipt: <strong>{item.receiptName}</strong>
                    </span>
                  )}
                  {item.linkUrl && (
                    <a
                      href={item.linkUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 font-semibold text-blue-700 dark:text-blue-300 hover:underline"
                    >
                      Open Link
                      <ExternalLink className="w-3 h-3" />
                    </a>
                  )}
                </div>

                <div className="text-[11px] text-slate-500 dark:text-slate-400">
                  By <strong className="text-[#050B18] dark:text-white">{item.authorName}</strong> ({item.authorRole})
                </div>

                <div className="flex flex-wrap items-center gap-2 pt-1 mt-auto border-t border-slate-200/80 dark:border-white/10">
                  {/* Production Quick Status Controls */}
                  {item.wing === 'Production' && canEdit && (
                    <>
                      {item.status !== 'in_progress' && item.status !== 'done' && (
                        <button
                          type="button"
                          onClick={() => void updateWorkspaceItem(item, { status: 'in_progress' })}
                          className="min-h-[34px] inline-flex items-center gap-1 px-2.5 rounded-lg bg-blue-600 text-white text-[11px] font-bold hover:bg-blue-700"
                        >
                          <Clock className="w-3 h-3" />
                          Start
                        </button>
                      )}
                      {item.status !== 'done' ? (
                        <button
                          type="button"
                          onClick={() => void updateWorkspaceItem(item, { status: 'done' })}
                          className="min-h-[34px] inline-flex items-center gap-1 px-2.5 rounded-lg bg-emerald-600 text-white text-[11px] font-bold hover:bg-emerald-700"
                        >
                          <CheckCircle2 className="w-3 h-3" />
                          Mark Done
                        </button>
                      ) : (
                        <button
                          type="button"
                          onClick={() => void updateWorkspaceItem(item, { status: 'todo' })}
                          className="min-h-[34px] px-2.5 rounded-lg border border-slate-300 dark:border-white/15 text-[11px] font-semibold text-[#050B18] dark:text-white"
                        >
                          Reopen
                        </button>
                      )}
                    </>
                  )}

                  {/* Submit for Publishing / Approval */}
                  {item.wing !== 'Production' && item.status === 'draft' && canEdit && (
                    <button
                      type="button"
                      onClick={() => void updateWorkspaceItem(item, { status: 'submitted' })}
                      className="min-h-[34px] inline-flex items-center gap-1 px-2.5 rounded-lg bg-[#E5C67E] text-[#050B18] text-[11px] font-bold hover:opacity-90"
                    >
                      <Send className="w-3 h-3" />
                      Submit
                    </button>
                  )}

                  {/* Executive Approve / Reject */}
                  {isAdmin && item.wing !== 'Production' && item.status === 'submitted' && (
                    <>
                      <button
                        type="button"
                        onClick={() => void updateWorkspaceItem(item, { status: 'approved' })}
                        className="min-h-[34px] inline-flex items-center gap-1 px-2.5 rounded-lg bg-emerald-600 text-white text-[11px] font-bold"
                      >
                        <ShieldCheck className="w-3 h-3" />
                        Approve
                      </button>
                      <button
                        type="button"
                        onClick={() => void updateWorkspaceItem(item, { status: 'rejected' })}
                        className="min-h-[34px] px-2.5 rounded-lg bg-rose-600 text-white text-[11px] font-bold"
                      >
                        Revise
                      </button>
                    </>
                  )}

                  {canEdit && (
                    <button
                      type="button"
                      onClick={() => openEditForm(item)}
                      className="min-h-[34px] px-2.5 rounded-lg border border-slate-300 dark:border-white/15 text-[11px] font-semibold text-[#050B18] dark:text-white hover:bg-slate-100 dark:hover:bg-white/10"
                    >
                      Edit
                    </button>
                  )}

                  {canDelete && (
                    <button
                      type="button"
                      onClick={() => setConfirmDelete(item)}
                      className="ml-auto min-h-[34px] inline-flex items-center gap-1 px-2.5 rounded-lg border border-rose-500/35 text-[11px] font-semibold text-rose-700 dark:text-rose-300 hover:bg-rose-500/10"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                      Delete
                    </button>
                  )}
                </div>
              </article>
            );
          })}
        </div>
      )}

      {/* In-App Delete Confirmation Modal */}
      {confirmDelete && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-sm p-4">
          <div className="w-full max-w-sm rounded-3xl bg-white dark:bg-[#0A1326] border border-slate-200 dark:border-rose-500/40 p-6 space-y-4 shadow-2xl">
            <h4 className="text-base font-bold text-[#050B18] dark:text-white">
              Delete Workspace Entry?
            </h4>
            <p className="text-xs text-slate-600 dark:text-[#CBD5E1]">
              Permanently remove <strong>{confirmDelete.title}</strong> from the {confirmDelete.wing} workspace?
            </p>
            <div className="flex items-center justify-end gap-2">
              <button
                type="button"
                onClick={() => setConfirmDelete(null)}
                className="min-h-[40px] px-4 rounded-xl border border-slate-300 dark:border-white/15 text-xs font-semibold text-[#050B18] dark:text-white"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={async () => {
                  const target = confirmDelete;
                  setConfirmDelete(null);
                  await deleteWorkspaceItem(target);
                }}
                className="min-h-[40px] px-4 rounded-xl bg-rose-600 text-white text-xs font-bold hover:bg-rose-700"
              >
                Confirm Delete
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
