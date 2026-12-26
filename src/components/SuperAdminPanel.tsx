import React, { useMemo, useState } from 'react';
import {
  CheckCircle2,
  Clock,
  Crown,
  Mail,
  ShieldAlert,
  ShieldCheck,
  UserMinus,
  Users,
  XCircle,
} from 'lucide-react';
import { useGateway } from '../context/GatewayContext';
import { DIRECTORY_SLOTS } from '../data/societyData';
import { formatRequestedRole } from '../lib/roleHelpers';
import type { DirectorySlot, RoleApprovalRequest } from '../types';
import { MemberAvatar } from './MemberAvatar';

export const SuperAdminPanel: React.FC = () => {
  const {
    isSuperAdmin,
    roleApprovalRequests,
    pendingRoleRequestsCount,
    adminRoster,
    directoryAppointments,
    registeredUsers,
    resolveMemberAvatar,
    approveRoleRequestSuperAdmin,
    rejectRoleRequestSuperAdmin,
    vacateDirectorySlot,
  } = useGateway();

  const [processingUid, setProcessingUid] = useState<string | null>(null);
  const [revokingSlotId, setRevokingSlotId] = useState<string | null>(null);
  const [replaceConflict, setReplaceConflict] = useState<{
    req: RoleApprovalRequest;
    currentHolderName: string;
    roleLabel: string;
  } | null>(null);

  const pendingRequests = useMemo(
    () => roleApprovalRequests.filter((r) => r.status === 'pending'),
    [roleApprovalRequests]
  );

  const pastRequests = useMemo(
    () => roleApprovalRequests.filter((r) => r.status !== 'pending').slice(0, 12),
    [roleApprovalRequests]
  );

  const governedSlots = useMemo(
    () => DIRECTORY_SLOTS.filter((s) => s.group === 'Executive' || s.group === 'Mentor'),
    []
  );

  // Strictly hidden from everyone except verified abbasrohail106@gmail.com
  if (!isSuperAdmin) return null;

  const resolveActiveExecutive = (slot: DirectorySlot) => {
    const appt = directoryAppointments[slot.slotId];
    const adminRec = slot.executiveAdminRole
      ? adminRoster.find((a) => a.role === slot.executiveAdminRole)
      : undefined;

    const uid = appt?.userId || adminRec?.uid || '';
    if (!uid) return null;

    const regUser = registeredUsers.find((u) => u.uid === uid);
    return {
      uid,
      name: appt?.studentName || regUser?.studentName || adminRec?.name || regUser?.displayName || slot.roleTitle,
      email: appt?.contactEmail || adminRec?.email || regUser?.email || '',
      rollNumber: appt?.rollNumber || regUser?.rollNumber || '',
      department: appt?.department || regUser?.department || '',
      photoURL: appt?.photoURL || regUser?.photoURL || '',
      cnicVerified: Boolean(regUser?.cnicVerified),
    };
  };

  const handleApprove = async (req: RoleApprovalRequest, replaceExisting = false) => {
    setProcessingUid(req.uid);
    try {
      const res = await approveRoleRequestSuperAdmin(req, { replaceExisting });
      if (!res.ok && res.conflict && !replaceExisting) {
        setReplaceConflict({
          req,
          currentHolderName: res.conflict.name,
          roleLabel: res.conflict.roleLabel,
        });
      } else {
        setReplaceConflict(null);
      }
    } finally {
      setProcessingUid(null);
    }
  };

  const handleReject = async (req: RoleApprovalRequest) => {
    setProcessingUid(req.uid);
    try {
      await rejectRoleRequestSuperAdmin(req);
    } finally {
      setProcessingUid(null);
    }
  };

  const handleRevoke = async (slot: DirectorySlot) => {
    setRevokingSlotId(slot.slotId);
    try {
      await vacateDirectorySlot(slot);
    } finally {
      setRevokingSlotId(null);
    }
  };

  const activeExecCount = governedSlots
    .filter((s) => s.group === 'Executive')
    .filter((s) => Boolean(resolveActiveExecutive(s))).length;
  const mentorSlot = governedSlots.find((s) => s.group === 'Mentor');
  const mentorActive = Boolean(mentorSlot && resolveActiveExecutive(mentorSlot));

  return (
    <section className="mx-auto max-w-7xl px-4 sm:px-6 py-6 space-y-8">
      {/* Super Admin Royal Command Banner */}
      <div className="glass-executive rounded-3xl p-6 sm:p-8 flex flex-col lg:flex-row lg:items-center justify-between gap-6">
        <div className="flex items-start gap-4">
          <div className="w-12 h-12 rounded-2xl bg-[#E5C67E]/15 border border-[#E5C67E]/45 text-[#9A6B16] dark:text-[#E5C67E] flex items-center justify-center shrink-0">
            <Crown className="w-6 h-6" />
          </div>
          <div>
            <p className="text-xs font-bold text-[#9A6B16] dark:text-[#E5C67E]">
              Restricted Governance Console · Super Admin Only
            </p>
            <h1 className="text-2xl sm:text-3xl font-display font-bold tracking-tight text-[#050B18] dark:text-white mt-0.5">
              Executive Approvals &amp; Access Control
            </h1>
            <p className="text-sm text-slate-700 dark:text-[#E2E8F0] mt-1 max-w-2xl">
              Review pending CNIC-verified claims, approve or reject President, Vice President, Supervisor, and Society Mentor requests, and revoke or replace single-slot appointments with zero self-service bypasses.
            </p>
          </div>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 shrink-0">
          <div className="rounded-2xl bg-white/85 dark:bg-[#050B18]/80 border border-slate-200 dark:border-[#E11D48]/40 px-4 py-3 text-center">
            <p className="text-[13px] font-semibold text-slate-600 dark:text-[#E2E8F0]">Pending</p>
            <p
              className={`font-mono text-2xl font-bold tabular-nums mt-0.5 ${
                pendingRoleRequestsCount > 0
                  ? 'text-[#E11D48] dark:text-[#FB7185]'
                  : 'text-[#050B18] dark:text-white'
              }`}
            >
              {pendingRoleRequestsCount}
            </p>
          </div>
          <div className="rounded-2xl bg-white/85 dark:bg-[#050B18]/80 border border-slate-200 dark:border-[#E5C67E]/35 px-4 py-3 text-center">
            <p className="text-[13px] font-semibold text-slate-600 dark:text-[#E2E8F0]">Executives</p>
            <p className="font-mono text-2xl font-bold tabular-nums text-[#9A6B16] dark:text-[#E5C67E] mt-0.5">
              {activeExecCount}/3
            </p>
          </div>
          <div className="rounded-2xl bg-white/85 dark:bg-[#050B18]/80 border border-slate-200 dark:border-[#E5C67E]/35 px-4 py-3 text-center">
            <p className="text-[13px] font-semibold text-slate-600 dark:text-[#E2E8F0]">Mentor</p>
            <p className="font-mono text-2xl font-bold tabular-nums text-[#9A6B16] dark:text-[#E5C67E] mt-0.5">
              {mentorActive ? '1/1' : '0/1'}
            </p>
          </div>
          <div className="rounded-2xl bg-white/85 dark:bg-[#050B18]/80 border border-slate-200 dark:border-white/15 px-4 py-3 text-center">
            <p className="text-[13px] font-semibold text-slate-600 dark:text-[#E2E8F0]">Members</p>
            <p className="font-mono text-2xl font-bold tabular-nums text-[#050B18] dark:text-white mt-0.5">
              {registeredUsers.length}
            </p>
          </div>
        </div>
      </div>

      {/* Section 1: Pending Executive Requests */}
      <div className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <ShieldAlert className="w-5 h-5 text-[#E11D48] dark:text-[#FB7185]" />
            <h2 className="text-xl font-display font-bold text-[#050B18] dark:text-white">
              Pending Executive Requests
            </h2>
            {pendingRoleRequestsCount > 0 && (
              <span className="inline-flex items-center justify-center rounded-lg bg-[#E11D48] px-2.5 py-0.5 font-mono text-xs font-bold text-white tabular-nums">
                {pendingRoleRequestsCount} Waiting
              </span>
            )}
          </div>
          <p className="text-xs text-slate-600 dark:text-[#CBD5E1]">
            CNIC numbers are strictly masked (<span className="font-mono">XXXXX-*******-X</span>).
          </p>
        </div>

        {pendingRequests.length === 0 ? (
          <div className="glass-panel rounded-2xl p-8 text-center space-y-2">
            <CheckCircle2 className="w-8 h-8 mx-auto text-emerald-500" />
            <p className="text-base font-bold text-[#050B18] dark:text-white">
              No pending executive requests
            </p>
            <p className="text-sm text-slate-600 dark:text-[#CBD5E1]">
              When any student or faculty member submits a CNIC request for President, Vice President, Supervisor, or Society Mentor, it will appear here in real time.
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            {pendingRequests.map((req) => {
              const busy = processingUid === req.uid;
              return (
                <article
                  key={req.uid}
                  className="glass-executive rounded-2xl p-5 space-y-4 border-[#E11D48]/35 dark:border-[#E5C67E]/40"
                >
                  <div className="flex items-start gap-3.5">
                    <MemberAvatar
                      src={resolveMemberAvatar(req.uid)}
                      name={req.studentName}
                      size="md"
                      variant="executive"
                      className="mt-0.5"
                    />
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="inline-flex items-center gap-1 rounded-lg bg-[#E5C67E]/20 border border-[#E5C67E]/50 px-2.5 py-0.5 text-[13px] font-bold text-[#9A6B16] dark:text-[#E5C67E]">
                          Requested: {formatRequestedRole(req.requestedRole)}
                        </span>
                        {req.requestedRole === 'societyMentor' && (
                          <span className="inline-flex items-center rounded-lg bg-slate-200/80 dark:bg-white/10 px-2 py-0.5 text-[12px] font-semibold text-[#050B18] dark:text-[#E2E8F0]">
                            1-Slot Oversight
                          </span>
                        )}
                        <span className="inline-flex items-center gap-1 rounded-lg bg-amber-500/15 border border-amber-500/35 px-2.5 py-0.5 text-[13px] font-semibold text-amber-800 dark:text-amber-300">
                          <Clock className="w-3.5 h-3.5" />
                          Pending Review
                        </span>
                      </div>
                      <h3 className="text-lg font-bold text-[#050B18] dark:text-white mt-2 truncate">
                        {req.studentName}
                      </h3>
                      <p className="text-xs text-slate-700 dark:text-[#E2E8F0] inline-flex items-center gap-1.5 break-all">
                        <Mail className="w-3.5 h-3.5 shrink-0 text-slate-500" />
                        {req.email || 'No email provided'}
                      </p>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 text-xs">
                    <div className="rounded-xl bg-white/80 dark:bg-[#050B18]/80 border border-slate-200 dark:border-white/12 p-3">
                      <p className="text-slate-600 dark:text-[#CBD5E1]">Roll Number</p>
                      <p className="font-mono font-bold text-[#050B18] dark:text-white mt-0.5">
                        {req.rollNumber || 'Not set'}
                      </p>
                    </div>
                    <div className="rounded-xl bg-white/80 dark:bg-[#050B18]/80 border border-slate-200 dark:border-white/12 p-3">
                      <p className="text-slate-600 dark:text-[#CBD5E1]">Department</p>
                      <p className="font-semibold text-[#050B18] dark:text-white mt-0.5">
                        {req.department || 'Not set'}
                      </p>
                    </div>
                    <div className="rounded-xl bg-white/80 dark:bg-[#050B18]/80 border border-slate-200 dark:border-white/12 p-3">
                      <p className="text-slate-600 dark:text-[#CBD5E1]">Masked CNIC</p>
                      <p className="font-mono font-bold text-[#9A6B16] dark:text-[#E5C67E] mt-0.5">
                        {req.maskedCnic}
                      </p>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-2.5 pt-2 border-t border-slate-200 dark:border-white/12">
                    <button
                      type="button"
                      disabled={busy}
                      onClick={() => void handleApprove(req)}
                      className="flex-1 min-h-[44px] inline-flex items-center justify-center gap-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 px-4 text-sm font-bold text-white transition-colors disabled:opacity-50"
                    >
                      <CheckCircle2 className="w-4 h-4" />
                      {busy ? 'Processing...' : `Approve as ${formatRequestedRole(req.requestedRole)}`}
                    </button>
                    <button
                      type="button"
                      disabled={busy}
                      onClick={() => void handleReject(req)}
                      className="min-h-[44px] inline-flex items-center justify-center gap-2 rounded-xl bg-[#E11D48] hover:bg-[#BE123C] px-4 text-sm font-bold text-white transition-colors disabled:opacity-50"
                    >
                      <XCircle className="w-4 h-4" />
                      Reject
                    </button>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </div>

      {/* Section 2: Active Executives & Society Mentor Control */}
      <div className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <Users className="w-5 h-5 text-[#9A6B16] dark:text-[#E5C67E]" />
            <h2 className="text-xl font-display font-bold text-[#050B18] dark:text-white">
              Active Executives &amp; Society Mentor Control
            </h2>
          </div>
          <span className="text-xs font-semibold text-slate-600 dark:text-[#CBD5E1]">
            Revoking removes both privileges &amp; directory card immediately (Super Admin Only)
          </span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
          {governedSlots.map((slot) => {
            const holder = resolveActiveExecutive(slot);
            const revoking = revokingSlotId === slot.slotId;

            return (
              <div
                key={slot.slotId}
                className="glass-executive rounded-2xl p-5 flex flex-col justify-between gap-4"
              >
                <div className="space-y-2">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-bold text-[#9A6B16] dark:text-[#E5C67E]">
                      {slot.roleTitle}
                    </span>
                    {holder ? (
                      <span className="inline-flex items-center gap-1 rounded-md bg-emerald-500/15 border border-emerald-500/35 px-2 py-0.5 text-[13px] font-semibold text-emerald-700 dark:text-emerald-300">
                        <ShieldCheck className="w-3.5 h-3.5" />
                        Active
                      </span>
                    ) : (
                      <span className="inline-flex items-center rounded-md bg-slate-100 dark:bg-white/10 px-2 py-0.5 text-[13px] font-medium text-slate-600 dark:text-[#CBD5E1]">
                        Open
                      </span>
                    )}
                  </div>

                  {holder ? (
                    <div className="flex items-start gap-3.5 pt-1 min-w-0">
                      <MemberAvatar
                        src={resolveMemberAvatar(holder.uid, holder.photoURL)}
                        name={holder.name}
                        size="md"
                        variant="executive"
                      />
                      <div className="space-y-1 min-w-0">
                        <h3 className="text-lg font-bold text-[#050B18] dark:text-white truncate">
                          {holder.name}
                        </h3>
                        <p className="text-xs text-slate-700 dark:text-[#E2E8F0] break-all">
                          {holder.email}
                        </p>
                        {(holder.rollNumber || holder.department) && (
                          <p className="text-xs font-mono text-slate-600 dark:text-[#CBD5E1]">
                            {holder.department}
                            {holder.rollNumber ? ` · ${holder.rollNumber}` : ''}
                          </p>
                        )}
                        {holder.cnicVerified && (
                          <p className="text-[13px] font-semibold text-emerald-700 dark:text-emerald-300 inline-flex items-center gap-1 pt-0.5">
                            <ShieldCheck className="w-3.5 h-3.5" />
                            CNIC Verified
                          </p>
                        )}
                      </div>
                    </div>
                  ) : (
                    <div className="flex items-center gap-3 pt-1">
                      <MemberAvatar size="md" variant="open" />
                      <p className="text-sm text-slate-500 dark:text-[#CBD5E1]/75 italic">
                        Position Open — No executive currently appointed.
                      </p>
                    </div>
                  )}
                </div>

                {holder && (
                  <div className="pt-3 border-t border-slate-200 dark:border-white/12">
                    <button
                      type="button"
                      disabled={revoking}
                      onClick={() => void handleRevoke(slot)}
                      className="w-full min-h-[42px] inline-flex items-center justify-center gap-2 rounded-xl bg-[#E11D48]/12 border border-[#E11D48]/40 text-xs font-bold text-[#E11D48] dark:text-[#FB7185] hover:bg-[#E11D48] hover:text-white transition-colors disabled:opacity-50"
                    >
                      <UserMinus className="w-4 h-4" />
                      {revoking ? 'Revoking Role...' : `Revoke ${slot.roleTitle} Role`}
                    </button>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>

      {/* Section 3: Recent Approval Decisions */}
      {pastRequests.length > 0 && (
        <div className="space-y-3">
          <h2 className="text-lg font-display font-bold text-[#050B18] dark:text-white">
            Recent Decisions ({pastRequests.length})
          </h2>
          <div className="glass-panel rounded-2xl divide-y divide-slate-200 dark:divide-white/10 px-4">
            {pastRequests.map((req) => (
              <div
                key={req.uid}
                className="py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs"
              >
                <div className="min-w-0">
                  <p className="font-bold text-[#050B18] dark:text-white truncate">
                    {req.studentName}{' '}
                    <span className="font-normal text-slate-600 dark:text-[#CBD5E1]">
                      — {formatRequestedRole(req.requestedRole)} ({req.email})
                    </span>
                  </p>
                  <p className="font-mono text-slate-600 dark:text-[#CBD5E1] mt-0.5">
                    {req.rollNumber ? `${req.rollNumber} · ` : ''}
                    CNIC: {req.maskedCnic}
                    {req.reviewedAt ? ` · Reviewed ${req.reviewedAt}` : ''}
                  </p>
                </div>
                <span
                  className={`inline-flex items-center gap-1 rounded-lg px-2.5 py-1 text-[13px] font-bold self-start sm:self-center shrink-0 ${
                    req.status === 'approved'
                      ? 'bg-emerald-500/15 border border-emerald-500/35 text-emerald-700 dark:text-emerald-300'
                      : 'bg-[#E11D48]/12 border border-[#E11D48]/35 text-[#E11D48] dark:text-[#FB7185]'
                  }`}
                >
                  {req.status === 'approved' ? (
                    <CheckCircle2 className="w-3.5 h-3.5" />
                  ) : (
                    <XCircle className="w-3.5 h-3.5" />
                  )}
                  {req.status === 'approved' ? 'Approved' : 'Rejected'}
                </span>
              </div>
            ))}
          </div>
        </div>
      )}
      {/* In-App 1-Slot Conflict / Replace Confirmation Modal */}
      {replaceConflict && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 backdrop-blur-sm p-4">
          <div className="w-full max-w-md rounded-3xl bg-white dark:bg-[#0A1326] border border-[#E5C67E]/45 p-6 space-y-4 shadow-2xl">
            <h3 className="text-lg font-display font-bold text-[#050B18] dark:text-white">
              Replace Current {replaceConflict.roleLabel}?
            </h3>
            <p className="text-sm text-slate-600 dark:text-[#CBD5E1] leading-relaxed">
              <strong className="text-[#050B18] dark:text-white">
                {replaceConflict.roleLabel}
              </strong>{' '}
              is a single-slot role currently held by{' '}
              <strong className="text-[#050B18] dark:text-white">
                {replaceConflict.currentHolderName}
              </strong>
              . Confirming will revoke their current access and immediately appoint{' '}
              <strong className="text-[#050B18] dark:text-white">
                {replaceConflict.req.studentName}
              </strong>{' '}
              with both actions recorded in the audit log.
            </p>
            <div className="flex items-center justify-end gap-2 pt-1">
              <button
                type="button"
                onClick={() => setReplaceConflict(null)}
                className="min-h-[42px] px-4 rounded-xl border border-slate-300 dark:border-white/15 text-xs font-semibold text-[#050B18] dark:text-white"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={processingUid === replaceConflict.req.uid}
                onClick={() => void handleApprove(replaceConflict.req, true)}
                className="min-h-[42px] inline-flex items-center gap-1.5 px-4 rounded-xl bg-amber-600 hover:bg-amber-700 text-white text-xs font-bold disabled:opacity-50"
              >
                <CheckCircle2 className="w-4 h-4" />
                {processingUid === replaceConflict.req.uid
                  ? 'Replacing...'
                  : `Confirm Replace & Approve`}
              </button>
            </div>
          </div>
        </div>
      )}
    </section>
  );
};
