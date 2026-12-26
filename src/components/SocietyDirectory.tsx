import React, { useEffect, useMemo, useState } from 'react';
import {
  AlertCircle,
  AlertTriangle,
  Camera,
  CheckCircle2,
  Edit3,
  FileDown,
  KeyRound,
  Lock,
  Mail,
  Phone,
  Save,
  Search,
  Shield,
  ShieldCheck,
  Trash2,
  UserCheck,
  UserMinus,
  UserPlus,
  Users,
  X,
} from 'lucide-react';
import { useGateway } from '../context/GatewayContext';
import {
  DIRECTORY_SLOTS,
  EBLITE_LOGO_URL,
  EBLITE_PDF_URL,
  SOCIETY_DECLARATION,
  SOCIETY_VISION,
} from '../data/societyData';
import { compressAvatarImage, maskCnic } from '../lib/localStore';
import type { DirectoryAppointment, DirectoryGroup, DirectorySlot, UserProfile } from '../types';
import { ExecutiveSignaturesPanel } from './ExecutiveSignaturesPanel';
import { MemberAvatar } from './MemberAvatar';
import { MentorReportPanel } from './MentorReportPanel';
import { RoleWorkspacePanel } from './RoleWorkspacePanel';

const GROUPS: Array<{
  key: DirectoryGroup;
  title: string;
  subtitle: string;
}> = [
  {
    key: 'Executive',
    title: 'Executive Cabinet',
    subtitle: 'President, Vice President & Faculty Supervisor (3)',
  },
  {
    key: 'Mentor',
    title: 'Society Mentor',
    subtitle: 'Performance Review, Audit Oversight & WhatsApp Reporting (1)',
  },
  {
    key: 'Finance',
    title: 'Finance Team',
    subtitle: 'Treasury Coordination & Event Logistics (4)',
  },
  {
    key: 'Secretariat',
    title: 'General Secretaries',
    subtitle: 'Secretariat & Departmental Coordination (3)',
  },
  {
    key: 'JuniorCore',
    title: 'Junior Core (2025 & 2026 Sessions)',
    subtitle: 'Directors & Co-Directors of Media, Content & Design (6)',
  },
  {
    key: 'Production',
    title: 'Team Production House',
    subtitle: 'Stage Direction, Film, Audio, Rigging, Lighting & Archive (12)',
  },
];

export const SocietyDirectory: React.FC<{
  onGoToProfile?: () => void;
  onOpenBudget?: () => void;
}> = ({ onGoToProfile, onOpenBudget }) => {
  const {
    user,
    profile,
    cachedProfile,
    cnicVerification,
    isSuperAdmin,
    isAdmin,
    isAdminOrMentor,
    isPresidentOrVP,
    isCnicVerifiedExec,
    userRole,
    helpline,
    adminRoster,
    directoryAppointments,
    memberAvatars,
    registeredUsers,
    resolveMemberAvatar,
    uploadMemberAvatar,
    removeMemberAvatar,
    canManageRoleSlot,
    getUserActiveRole,
    signDeclarationPledge,
    appointDirectorySlot,
    vacateDirectorySlot,
    revokeUserRole,
    deleteUserAccountBySuperAdmin,
    saveHelplineAdmin,
    showToast,
  } = useGateway();

  const activeProfile = profile ?? cachedProfile;
  const pledgeSigned = Boolean(activeProfile?.pledgeSigned);
  const [pledgeChecked, setPledgeChecked] = useState(pledgeSigned);
  const [signingPledge, setSigningPledge] = useState(false);

  // Intuitive 'Manage & Assign Organizers' Panel State (Super Admin, President & Vice President)
  const [userSearch, setUserSearch] = useState('');
  const [rowSlotMap, setRowSlotMap] = useState<Record<string, string>>({});
  const [assigningUid, setAssigningUid] = useState<string | null>(null);
  const [revokingUid, setRevokingUid] = useState<string | null>(null);
  const [uploadingAvatarUid, setUploadingAvatarUid] = useState<string | null>(null);
  const [userPendingDelete, setUserPendingDelete] = useState<UserProfile | null>(null);
  const [deletingTargetUser, setDeletingTargetUser] = useState(false);

  // Editable Emergency Campus Helpline (President, Vice President & Supervisor ONLY)
  const [editingHelpline, setEditingHelpline] = useState(false);
  const [campusSecurity, setCampusSecurity] = useState(helpline.campusSecurity);
  const [medicalCenter, setMedicalCenter] = useState(helpline.medicalCenter);
  const [departmentDesk, setDepartmentDesk] = useState(helpline.departmentDesk);
  const [additionalLabel, setAdditionalLabel] = useState(helpline.additionalHelplineLabel || '');
  const [additionalNumber, setAdditionalNumber] = useState(helpline.additionalHelplineNumber || '');
  const [savingHelpline, setSavingHelpline] = useState(false);

  useEffect(() => {
    setCampusSecurity(helpline.campusSecurity);
    setMedicalCenter(helpline.medicalCenter);
    setDepartmentDesk(helpline.departmentDesk);
    setAdditionalLabel(helpline.additionalHelplineLabel || '');
    setAdditionalNumber(helpline.additionalHelplineNumber || '');
  }, [helpline]);

  const filteredUsers = useMemo(() => {
    const q = userSearch.trim().toLowerCase();
    if (!q) return registeredUsers;
    return registeredUsers.filter((u) => {
      const hay = `${u.studentName} ${u.displayName} ${u.rollNumber} ${u.email} ${u.department}`.toLowerCase();
      return hay.includes(q);
    });
  }, [registeredUsers, userSearch]);

  const executiveSlots = DIRECTORY_SLOTS.filter((s) => s.group === 'Executive');

  // Resolve real holder for Executive & Organizer slots so President / VP / Supervisor cards stay synced
  const resolveSlotAppointment = (slot: DirectorySlot): DirectoryAppointment | null => {
    const direct = directoryAppointments[slot.slotId];
    if (direct) return direct;

    if (slot.executiveAdminRole) {
      const adminMatch = adminRoster.find((a) => a.role === slot.executiveAdminRole);
      if (adminMatch) {
        const regUser = registeredUsers.find((u) => u.uid === adminMatch.uid);
        return {
          slotId: slot.slotId,
          roleTitle: slot.roleTitle,
          group: 'Executive',
          userId: adminMatch.uid,
          studentName: regUser?.studentName || adminMatch.name || regUser?.displayName || slot.roleTitle,
          rollNumber: regUser?.rollNumber || '',
          department: regUser?.department || '',
          sessionSpan: regUser?.sessionSpan || '',
          contactEmail: adminMatch.email || regUser?.email || '',
          photoURL: regUser?.photoURL || '',
          appointedBy: adminMatch.assignedBy || adminMatch.uid,
          visibility: 'public',
        };
      }

      if (
        slot.executiveAdminRole === userRole &&
        adminRoster.some((a) => a.uid === user?.uid && a.role === userRole) &&
        (activeProfile || user)
      ) {
        return {
          slotId: slot.slotId,
          roleTitle: slot.roleTitle,
          group: 'Executive',
          userId: activeProfile?.uid || user?.uid || '',
          studentName:
            activeProfile?.studentName ||
            activeProfile?.displayName ||
            user?.displayName ||
            slot.roleTitle,
          rollNumber: activeProfile?.rollNumber || '',
          department: activeProfile?.department || '',
          sessionSpan: activeProfile?.sessionSpan || '',
          contactEmail: activeProfile?.email || user?.email || '',
          photoURL: activeProfile?.photoURL || user?.photoURL || '',
          appointedBy: user?.uid || '',
          visibility: 'public',
        };
      }
    }

    return null;
  };

  const appointedCount = DIRECTORY_SLOTS.filter((s) => Boolean(resolveSlotAppointment(s))).length;

  const manageableSlots = useMemo(
    () => DIRECTORY_SLOTS.filter((s) => canManageRoleSlot(s)),
    [canManageRoleSlot]
  );

  const defaultOpenSlotId = useMemo(() => {
    const firstOpen = manageableSlots.find((s) => !resolveSlotAppointment(s));
    return firstOpen?.slotId || manageableSlots[0]?.slotId || '';
  }, [manageableSlots, directoryAppointments, adminRoster, userRole]);

  const handlePledge = async () => {
    setSigningPledge(true);
    try {
      await signDeclarationPledge();
    } finally {
      setSigningPledge(false);
    }
  };

  const handleOneClickAssign = async (targetUser: UserProfile) => {
    const slotId = rowSlotMap[targetUser.uid] || defaultOpenSlotId;
    const slot = DIRECTORY_SLOTS.find((s) => s.slotId === slotId);
    if (!slot) return;
    setAssigningUid(targetUser.uid);
    try {
      await appointDirectorySlot(slot, targetUser);
    } finally {
      setAssigningUid(null);
    }
  };

  const handleRevokeUserRole = async (targetUser: UserProfile) => {
    setRevokingUid(targetUser.uid);
    try {
      await revokeUserRole(targetUser);
    } finally {
      setRevokingUid(null);
    }
  };

  const handleAdminUploadMemberAvatar = async (
    targetUser: UserProfile,
    e: React.ChangeEvent<HTMLInputElement>
  ) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setUploadingAvatarUid(targetUser.uid);
    try {
      const compressed = await compressAvatarImage(file);
      const label = targetUser.studentName || targetUser.displayName || targetUser.email;
      await uploadMemberAvatar(targetUser.uid, compressed, label);
    } catch (err) {
      showToast(
        err instanceof Error ? err.message : 'Could not process the selected profile picture.',
        'error'
      );
    } finally {
      setUploadingAvatarUid(null);
    }
  };

  const handleAdminRemoveMemberAvatar = async (targetUser: UserProfile) => {
    setUploadingAvatarUid(targetUser.uid);
    try {
      const label = targetUser.studentName || targetUser.displayName || targetUser.email;
      await removeMemberAvatar(targetUser.uid, label);
    } finally {
      setUploadingAvatarUid(null);
    }
  };

  const handleConfirmSuperAdminDeleteUser = async () => {
    if (!userPendingDelete) return;
    setDeletingTargetUser(true);
    try {
      const ok = await deleteUserAccountBySuperAdmin(userPendingDelete);
      if (ok) {
        setUserPendingDelete(null);
      }
    } finally {
      setDeletingTargetUser(false);
    }
  };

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
      setEditingHelpline(false);
    } finally {
      setSavingHelpline(false);
    }
  };

  return (
    <section className="mx-auto max-w-7xl px-4 sm:px-6 py-6 space-y-10">
      {/* Royal Charter Banner Header */}
      <div className="glass-executive rounded-3xl p-6 sm:p-8 flex flex-col md:flex-row md:items-center justify-between gap-6">
        <div className="flex items-center gap-4">
          <img
            src={EBLITE_LOGO_URL}
            alt="EBLITE Society Crest"
            referrerPolicy="no-referrer"
            className="w-16 h-16 sm:w-20 sm:h-20 rounded-2xl object-cover bg-[#050B18] ring-2 ring-[#E5C67E]/55 shrink-0"
          />
          <div>
            <p className="text-xs font-semibold text-[#9A6B16] dark:text-[#E5C67E]">
              University of Azad Jammu &amp; Kashmir (UAJK)
            </p>
            <h1 className="text-2xl sm:text-3xl font-display font-bold tracking-tight text-[#050B18] dark:text-white mt-0.5">
              Society Directory &amp; Charter
            </h1>
            <p className="text-sm text-slate-700 dark:text-[#CBD5E1] mt-1">
              Electrical &amp; Biomedical Leaders in Innovation, Technology &amp; Engineering
            </p>
          </div>
        </div>

        <a
          href={EBLITE_PDF_URL}
          download="EBLITE-Society-Official-Charter.pdf"
          className="min-h-[44px] inline-flex items-center justify-center gap-2 rounded-xl bg-[#050B18] dark:bg-white px-4 py-2.5 text-sm font-bold text-white dark:text-[#050B18] hover:opacity-90 transition-opacity whitespace-nowrap shrink-0"
        >
          <FileDown className="w-4 h-4" />
          Download Official Charter PDF
        </a>
      </div>

      {/* 0. Mentor Role-Wise Performance Report & WhatsApp Share (Mentor & Executive Admins) */}
      {isAdminOrMentor && <MentorReportPanel />}

      {/* 0b. Role-Based Action Workspaces (Finance, Secretariat, Junior Core, Production 12-slot & Member Overview) */}
      <RoleWorkspacePanel onOpenBudget={onOpenBudget} />

      {/* 1. Manage & Assign Organizers Panel (Super Admin, President & Vice President) */}
      {isPresidentOrVP && (
        <div className="glass-executive rounded-3xl p-6 space-y-5">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex items-start gap-3">
              <div className="w-10 h-10 rounded-xl bg-[#E5C67E]/15 text-[#9A6B16] dark:text-[#E5C67E] border border-[#E5C67E]/35 flex items-center justify-center shrink-0">
                <Shield className="w-5 h-5" />
              </div>
              <div>
                <h2 className="text-lg font-display font-bold text-[#050B18] dark:text-white">
                  Manage &amp; Assign Organizers ({isSuperAdmin ? 'Super Admin' : userRole})
                </h2>
                <p className="text-xs text-slate-700 dark:text-[#CBD5E1] mt-0.5">
                  Strict one-role-per-user policy active. Remove a member&apos;s existing role first before assigning a new one.{' '}
                  {isSuperAdmin
                    ? 'As Super Admin, you have exclusive authority over President and Supervisor roles, full control across all organizer slots, and permanent user removal.'
                    : userRole === 'President'
                      ? 'As President, you can assign and remove the Vice President and all Organizer roles (Finance Team, General Secretary, Junior Core, Production House). President and Supervisor roles are protected (Super Admin only).'
                      : 'As Vice President, you can assign and remove all Organizer roles (Finance Team, General Secretary, Junior Core, Production House). President and Supervisor roles are protected (Super Admin only).'}
                </p>
              </div>
            </div>
            <span className="text-xs font-mono font-bold text-[#9A6B16] dark:text-[#E5C67E] whitespace-nowrap tabular-nums">
              {registeredUsers.length} Users · {appointedCount}/{DIRECTORY_SLOTS.length} Assigned
            </span>
          </div>

          {!isCnicVerifiedExec && onGoToProfile && (
            <div className="rounded-2xl bg-[#E5C67E]/10 border border-[#E5C67E]/35 px-4 py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <p className="text-xs text-slate-700 dark:text-[#E2E8F0] inline-flex items-center gap-2">
                <KeyRound className="w-4 h-4 text-[#9A6B16] dark:text-[#E5C67E] shrink-0" />
                Optional: Submit your private CNIC in Profile Settings for Super Admin verification to display your verified executive badge.
              </p>
              <button
                type="button"
                onClick={onGoToProfile}
                className="min-h-[38px] inline-flex items-center justify-center rounded-xl border border-[#E5C67E]/45 px-3 text-xs font-bold text-[#9A6B16] dark:text-[#E5C67E] hover:bg-[#E5C67E]/15 whitespace-nowrap shrink-0"
              >
                Submit CNIC
              </button>
            </div>
          )}

          <div className="space-y-3">
              <div className="relative">
                <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="search"
                  value={userSearch}
                  onChange={(e) => setUserSearch(e.target.value)}
                  placeholder="Search registered users by name, roll number, email, or department..."
                  className="w-full min-h-[42px] rounded-xl bg-white dark:bg-[#050B18]/85 border border-slate-300 dark:border-white/15 pl-10 pr-4 text-xs text-[#050B18] dark:text-white placeholder:text-slate-400"
                />
              </div>

              {filteredUsers.length === 0 ? (
                <p className="text-xs text-slate-600 dark:text-[#CBD5E1] py-3">
                  No registered users match your search.
                </p>
              ) : (
                <div className="max-h-96 overflow-y-auto divide-y divide-slate-200 dark:divide-white/10 rounded-2xl border border-slate-200 dark:border-white/12 bg-white/80 dark:bg-[#050B18]/75 px-4">
                  {filteredUsers.map((u) => {
                    const activeRole = getUserActiveRole(u.uid);
                    const hasActiveRole = Boolean(activeRole);
                    const canRemoveThisUserRole = activeRole ? canManageRoleSlot(activeRole) : false;
                    const chosenSlotId =
                      rowSlotMap[u.uid] && manageableSlots.some((s) => s.slotId === rowSlotMap[u.uid])
                        ? rowSlotMap[u.uid]
                        : defaultOpenSlotId;
                    const chosenSlot = DIRECTORY_SLOTS.find((s) => s.slotId === chosenSlotId);
                    const chosenSlotOccupied = chosenSlot
                      ? Boolean(resolveSlotAppointment(chosenSlot))
                      : true;
                    const ownMaskedCnic =
                      u.uid === activeProfile?.uid && cnicVerification?.cnic
                        ? maskCnic(cnicVerification.cnic)
                        : null;
                    const lockNotice =
                      'This user already holds a role. Remove their current role first before assigning a new one.';

                    const memberAvatarSrc = resolveMemberAvatar(u.uid, u.photoURL);
                    const hasCustomPhoto = Boolean(memberAvatars[u.uid]);
                    const isUploadingThisAvatar = uploadingAvatarUid === u.uid;

                    return (
                      <div
                        key={u.uid}
                        className="py-3.5 flex flex-col lg:flex-row lg:items-center justify-between gap-3 text-xs"
                      >
                        <div className="flex items-start gap-3 min-w-0">
                          <MemberAvatar
                            src={memberAvatarSrc}
                            name={u.studentName || u.displayName}
                            size="sm"
                            variant={
                              activeRole?.group === 'Executive'
                                ? 'executive'
                                : activeRole
                                  ? 'organizer'
                                  : 'member'
                            }
                            className="mt-0.5"
                          />
                          <div className="min-w-0 space-y-1.5">
                            <div className="flex flex-wrap items-center gap-2">
                              <p className="font-semibold text-[#050B18] dark:text-white truncate">
                                {u.studentName || u.displayName}{' '}
                                {u.rollNumber && (
                                  <span className="font-mono text-[#9A6B16] dark:text-[#E5C67E]">
                                    · {u.rollNumber}
                                  </span>
                                )}
                              </p>
                              {u.cnicVerified && (
                                <span className="inline-flex items-center gap-1 rounded-md bg-emerald-500/12 border border-emerald-500/30 px-2.5 py-0.5 text-[13px] font-semibold text-emerald-700 dark:text-emerald-300">
                                  <ShieldCheck className="w-3.5 h-3.5" />
                                  CNIC Verified
                                  {ownMaskedCnic && (
                                    <span className="font-mono text-emerald-800 dark:text-emerald-200 ml-0.5">
                                      · {ownMaskedCnic}
                                    </span>
                                  )}
                                </span>
                              )}
                              {activeRole && (
                                <span
                                  className={`inline-flex items-center gap-1 rounded-md px-2.5 py-0.5 text-[13px] font-bold border ${
                                    activeRole.group === 'Executive'
                                      ? 'bg-[#E5C67E]/15 border-[#E5C67E]/45 text-[#9A6B16] dark:text-[#E5C67E]'
                                      : 'bg-blue-500/12 border-blue-500/30 text-blue-700 dark:text-blue-300'
                                  }`}
                                >
                                  <UserCheck className="w-3.5 h-3.5" />
                                  Current Role: {activeRole.roleTitle}
                                </span>
                              )}
                            </div>
                            <p className="text-slate-700 dark:text-[#E2E8F0] truncate">
                              {u.email} {u.department ? `· ${u.department}` : ''}
                            </p>
                            {hasActiveRole && (
                              <p className="text-[13px] font-medium text-amber-800 dark:text-amber-300 inline-flex items-center gap-1.5">
                                <Lock className="w-3.5 h-3.5 shrink-0" />
                                {lockNotice}
                              </p>
                            )}
                          </div>
                        </div>

                        <div className="flex flex-wrap items-center gap-2 shrink-0">
                          <select
                            aria-label={`Select directory role for ${u.studentName || u.displayName}`}
                            value={hasActiveRole ? '' : chosenSlotId}
                            disabled={hasActiveRole || manageableSlots.length === 0}
                            title={hasActiveRole ? lockNotice : 'Select an open role to assign'}
                            onChange={(e) =>
                              setRowSlotMap((prev) => ({ ...prev, [u.uid]: e.target.value }))
                            }
                            className="min-h-[38px] max-w-[235px] rounded-xl bg-slate-50 dark:bg-[#0F1D3A] border border-slate-300 dark:border-white/15 px-2.5 text-xs text-[#050B18] dark:text-white disabled:opacity-55 disabled:cursor-not-allowed"
                          >
                            {hasActiveRole ? (
                              <option value="">Role Locked ({activeRole?.roleTitle})</option>
                            ) : (
                              GROUPS.map((g) => {
                                const groupSlots = manageableSlots.filter((s) => s.group === g.key);
                                if (groupSlots.length === 0) return null;
                                return (
                                  <optgroup key={g.key} label={g.title}>
                                    {groupSlots.map((s) => {
                                      const holder = resolveSlotAppointment(s);
                                      return (
                                        <option
                                          key={s.slotId}
                                          value={s.slotId}
                                          disabled={Boolean(holder)}
                                        >
                                          {s.roleTitle}{' '}
                                          {holder ? `(Occupied — ${holder.studentName})` : '(Open)'}
                                        </option>
                                      );
                                    })}
                                  </optgroup>
                                );
                              })
                            )}
                          </select>

                          <button
                            type="button"
                            disabled={
                              hasActiveRole ||
                              !chosenSlot ||
                              chosenSlotOccupied ||
                              assigningUid === u.uid
                            }
                            title={
                              hasActiveRole
                                ? lockNotice
                                : chosenSlotOccupied
                                  ? 'This position is occupied. Remove the current holder first.'
                                  : 'Assign selected role'
                            }
                            onClick={() => void handleOneClickAssign(u)}
                            className="min-h-[38px] inline-flex items-center gap-1.5 px-3.5 rounded-xl bg-[#050B18] dark:bg-[#E5C67E] text-white dark:text-[#050B18] font-bold hover:opacity-90 disabled:opacity-45 disabled:cursor-not-allowed"
                          >
                            <UserPlus className="w-3.5 h-3.5" />
                            {assigningUid === u.uid ? 'Assigning...' : 'Assign Role'}
                          </button>

                          {activeRole && (
                            <div className="inline-flex items-center gap-1.5">
                              <label
                                title={
                                  hasCustomPhoto
                                    ? `Replace profile picture for ${u.studentName || u.displayName}`
                                    : `Upload profile picture for ${u.studentName || u.displayName}`
                                }
                                className={`min-h-[38px] inline-flex items-center gap-1.5 px-3 rounded-xl bg-blue-500/12 border border-blue-500/35 text-blue-700 dark:text-blue-300 font-semibold hover:bg-blue-500/20 transition-colors cursor-pointer whitespace-nowrap ${
                                  isUploadingThisAvatar ? 'opacity-55 pointer-events-none' : ''
                                }`}
                              >
                                <Camera className="w-3.5 h-3.5" />
                                {isUploadingThisAvatar
                                  ? 'Saving...'
                                  : hasCustomPhoto
                                    ? 'Change Photo'
                                    : 'Upload Photo'}
                                <input
                                  type="file"
                                  accept="image/png,image/jpeg,image/webp"
                                  disabled={isUploadingThisAvatar}
                                  onChange={(e) => void handleAdminUploadMemberAvatar(u, e)}
                                  className="hidden"
                                />
                              </label>
                              {hasCustomPhoto && (
                                <button
                                  type="button"
                                  disabled={isUploadingThisAvatar}
                                  onClick={() => void handleAdminRemoveMemberAvatar(u)}
                                  title="Reset to Google photo / initials"
                                  aria-label={`Remove custom photo for ${u.studentName || u.displayName}`}
                                  className="min-h-[38px] min-w-[36px] inline-flex items-center justify-center rounded-xl border border-slate-300 dark:border-white/15 text-slate-600 dark:text-[#CBD5E1] hover:bg-slate-100 dark:hover:bg-white/10 disabled:opacity-50"
                                >
                                  <X className="w-3.5 h-3.5" />
                                </button>
                              )}
                            </div>
                          )}

                          {activeRole && canRemoveThisUserRole && (
                            <button
                              type="button"
                              disabled={revokingUid === u.uid}
                              onClick={() => void handleRevokeUserRole(u)}
                              className="min-h-[38px] inline-flex items-center gap-1.5 px-3 rounded-xl bg-[#E11D48]/12 border border-[#E11D48]/35 text-[#E11D48] dark:text-[#FB7185] font-semibold hover:bg-[#E11D48]/20 disabled:opacity-50"
                            >
                              <UserMinus className="w-3.5 h-3.5" />
                              {revokingUid === u.uid ? 'Removing...' : 'Remove Role'}
                            </button>
                          )}

                          {activeRole && !canRemoveThisUserRole && (
                            <span
                              title="Only the Super Admin can appoint or remove President, Supervisor, or Society Mentor roles."
                              className="min-h-[38px] inline-flex items-center gap-1.5 px-3 rounded-xl bg-slate-100 dark:bg-white/5 border border-slate-200 dark:border-white/15 text-[13px] font-semibold text-slate-700 dark:text-[#E2E8F0]"
                            >
                              <Lock className="w-3.5 h-3.5" />
                              Protected
                            </span>
                          )}

                          {isSuperAdmin && u.uid !== user?.uid && (
                            <button
                              type="button"
                              onClick={() => setUserPendingDelete(u)}
                              title="Permanently delete this user's profile, CNIC record, and all roles"
                              className="min-h-[38px] inline-flex items-center gap-1.5 px-3 rounded-xl bg-[#E11D48] text-white font-semibold hover:bg-[#BE123C] transition-colors"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                              Delete User
                            </button>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
        </div>
      )}

      {/* Executive Signatures Settings (President, Vice President, Supervisor & Super Admin ONLY) */}
      {isAdmin && <ExecutiveSignaturesPanel />}

      {/* Super Admin Permanent User Deletion Confirmation Modal */}
      {isSuperAdmin && userPendingDelete && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 backdrop-blur-sm p-4">
          <div className="w-full max-w-md rounded-3xl bg-white dark:bg-[#0A1326] border border-[#E11D48]/50 p-6 shadow-2xl space-y-4">
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-center gap-2.5 text-[#E11D48] dark:text-[#FB7185]">
                <AlertTriangle className="w-5 h-5 shrink-0" />
                <h3 className="text-lg font-bold">Permanently Delete User?</h3>
              </div>
              <button
                type="button"
                disabled={deletingTargetUser}
                onClick={() => setUserPendingDelete(null)}
                className="min-h-[40px] min-w-[40px] inline-flex items-center justify-center rounded-xl text-slate-600 dark:text-[#E2E8F0] hover:bg-slate-100 dark:hover:bg-white/10"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="rounded-2xl bg-slate-50 dark:bg-[#050B18]/85 border border-slate-200 dark:border-white/12 p-4 space-y-1 text-sm">
              <p className="font-bold text-[#050B18] dark:text-white">
                {userPendingDelete.studentName || userPendingDelete.displayName}
              </p>
              <p className="text-xs text-slate-700 dark:text-[#E2E8F0] break-all">
                {userPendingDelete.email}
                {userPendingDelete.rollNumber ? ` · ${userPendingDelete.rollNumber}` : ''}
              </p>
              {(() => {
                const targetRole = getUserActiveRole(userPendingDelete.uid);
                return targetRole ? (
                  <p className="text-xs font-semibold text-[#9A6B16] dark:text-[#E5C67E] pt-1">
                    Active Role to Vacate: {targetRole.roleTitle}
                  </p>
                ) : null;
              })()}
            </div>

            <p className="text-sm text-slate-700 dark:text-[#E2E8F0] leading-relaxed">
              This will permanently wipe their Firestore profile, private CNIC verification record, executive admin role, any Society Directory organizer slot (immediately resetting it to <strong>Position Open</strong>), and event registrations. This action cannot be undone.
            </p>

            <div className="flex items-center justify-end gap-2 pt-2">
              <button
                type="button"
                disabled={deletingTargetUser}
                onClick={() => setUserPendingDelete(null)}
                className="min-h-[44px] px-4 rounded-xl text-sm font-medium text-slate-700 dark:text-[#E2E8F0] hover:bg-slate-100 dark:hover:bg-white/10"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={deletingTargetUser}
                onClick={() => void handleConfirmSuperAdminDeleteUser()}
                className="min-h-[44px] inline-flex items-center gap-2 rounded-xl bg-[#E11D48] px-5 text-sm font-semibold text-white hover:bg-[#BE123C] disabled:opacity-50"
              >
                <Trash2 className="w-4 h-4" />
                {deletingTargetUser ? 'Deleting User...' : 'Delete Permanently'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* 2. Direct Executive Contact & Emergency Campus Helpline */}
      <div className="space-y-4">
        <div>
          <h2 className="text-xl sm:text-2xl font-display font-bold text-[#050B18] dark:text-white">
            Direct Executive Contact &amp; Campus Helpline
          </h2>
          <p className="text-sm text-slate-700 dark:text-[#CBD5E1] mt-0.5">
            Reach appointed Executive Cabinet officers directly or dial UAJK campus emergency services.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {executiveSlots.map((slot) => {
            const appt = resolveSlotAppointment(slot);
            const execAvatarSrc = appt ? resolveMemberAvatar(appt.userId, appt.photoURL) : '';
            return (
              <div
                key={slot.slotId}
                className="glass-executive rounded-2xl p-5 flex flex-col justify-between gap-4"
              >
                <div className="space-y-3">
                  <div className="flex items-center gap-3.5 min-w-0">
                    {appt ? (
                      <MemberAvatar
                        src={execAvatarSrc}
                        name={appt.studentName}
                        size="lg"
                        variant="executive"
                      />
                    ) : (
                      <MemberAvatar size="lg" variant="open" />
                    )}
                    <div className="min-w-0">
                      <p className="text-xs font-bold text-[#9A6B16] dark:text-[#E5C67E]">
                        {slot.roleTitle}
                      </p>
                      <h3 className="text-lg font-bold text-[#050B18] dark:text-white mt-0.5 truncate">
                        {appt ? appt.studentName : 'Position Open'}
                      </h3>
                      <p className="text-xs font-mono text-slate-600 dark:text-[#CBD5E1] mt-0.5 truncate">
                        {appt
                          ? `${appt.department || 'UAJK'} ${appt.rollNumber ? `· ${appt.rollNumber}` : ''}`
                          : slot.sessionTarget}
                      </p>
                    </div>
                  </div>
                  <p className="text-xs text-slate-700 dark:text-[#CBD5E1]/90 leading-relaxed">
                    {slot.focus}
                  </p>
                </div>

                {appt?.contactEmail ? (
                  <div className="pt-2 border-t border-slate-200 dark:border-white/10">
                    <a
                      href={`mailto:${appt.contactEmail}?subject=EBLITE%20Society%20Inquiry`}
                      className="w-full min-h-[42px] inline-flex items-center justify-center gap-1.5 rounded-xl bg-[#050B18] dark:bg-white text-white dark:text-[#050B18] text-xs font-bold hover:opacity-90 transition-opacity"
                    >
                      <Mail className="w-3.5 h-3.5" />
                      Email {slot.roleTitle}
                    </a>
                  </div>
                ) : (
                  <p className="text-xs text-slate-500 dark:text-[#CBD5E1]/70 pt-2 border-t border-slate-200 dark:border-white/10 italic">
                    Awaiting executive appointment
                  </p>
                )}
              </div>
            );
          })}
        </div>

        {/* Emergency Campus Helpline Strip (Editable EXCLUSIVELY by President, VP & Supervisor) */}
        <div className="rounded-2xl bg-[#E11D48]/8 dark:bg-[#E11D48]/12 border border-[#E11D48]/35 p-4 sm:p-5 space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="flex items-start gap-3">
              <AlertCircle className="w-5 h-5 text-[#E11D48] dark:text-[#FB7185] shrink-0 mt-0.5" />
              <div>
                <h3 className="text-sm font-bold text-[#E11D48] dark:text-[#FB7185]">
                  UAJK Emergency Campus Helpline
                </h3>
                <p className="text-xs text-slate-700 dark:text-[#CBD5E1] mt-0.5">
                  {helpline.departmentDesk} — Official campus security and medical emergency lines.
                </p>
              </div>
            </div>
            <div className="flex flex-wrap items-center gap-2 shrink-0">
              <a
                href={`tel:${helpline.campusSecurity}`}
                className="min-h-[42px] inline-flex items-center gap-1.5 rounded-xl bg-[#E11D48] px-4 text-xs font-semibold text-white hover:bg-[#BE123C] transition-colors whitespace-nowrap"
              >
                <Phone className="w-3.5 h-3.5" />
                Security: <span className="font-mono">{helpline.campusSecurity}</span>
              </a>
              <a
                href={`tel:${helpline.medicalCenter}`}
                className="min-h-[42px] inline-flex items-center gap-1.5 rounded-xl bg-white dark:bg-[#0A1326] border border-[#E11D48]/40 px-4 text-xs font-semibold text-[#E11D48] dark:text-[#FB7185] hover:bg-rose-50 dark:hover:bg-white/10 transition-colors whitespace-nowrap"
              >
                Medical: <span className="font-mono">{helpline.medicalCenter}</span>
              </a>
              {helpline.additionalHelplineNumber && (
                <a
                  href={`tel:${helpline.additionalHelplineNumber}`}
                  className="min-h-[42px] inline-flex items-center gap-1.5 rounded-xl bg-white dark:bg-[#0A1326] border border-[#E5C67E]/45 px-4 text-xs font-semibold text-[#050B18] dark:text-[#E5C67E] hover:bg-slate-50 dark:hover:bg-white/10 transition-colors whitespace-nowrap"
                >
                  {helpline.additionalHelplineLabel || 'Support'}:{' '}
                  <span className="font-mono">{helpline.additionalHelplineNumber}</span>
                </a>
              )}

              {isAdmin && (
                <button
                  type="button"
                  onClick={() => setEditingHelpline((v) => !v)}
                  className="min-h-[42px] inline-flex items-center gap-1.5 rounded-xl bg-[#050B18] dark:bg-[#E5C67E] px-3.5 text-xs font-bold text-white dark:text-[#050B18] hover:opacity-90 whitespace-nowrap"
                >
                  {editingHelpline ? (
                    <>
                      <X className="w-3.5 h-3.5" />
                      Close
                    </>
                  ) : (
                    <>
                      <Edit3 className="w-3.5 h-3.5" />
                      Edit Helpline
                    </>
                  )}
                </button>
              )}
            </div>
          </div>

          {/* Executive-Only Inline Helpline Editor */}
          {isAdmin && editingHelpline && (
            <form
              onSubmit={handleSaveHelpline}
              className="pt-4 border-t border-[#E11D48]/25 grid grid-cols-1 md:grid-cols-3 gap-3"
            >
              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-[#E2E8F0] mb-1">
                  Campus Security Number
                </label>
                <input
                  type="text"
                  required
                  minLength={3}
                  maxLength={40}
                  value={campusSecurity}
                  onChange={(e) => setCampusSecurity(e.target.value)}
                  className="w-full min-h-[42px] rounded-xl bg-white dark:bg-[#050B18] border border-slate-300 dark:border-white/15 px-3 font-mono text-sm text-[#050B18] dark:text-white"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-[#E2E8F0] mb-1">
                  Medical Center Number
                </label>
                <input
                  type="text"
                  required
                  minLength={3}
                  maxLength={40}
                  value={medicalCenter}
                  onChange={(e) => setMedicalCenter(e.target.value)}
                  className="w-full min-h-[42px] rounded-xl bg-white dark:bg-[#050B18] border border-slate-300 dark:border-white/15 px-3 font-mono text-sm text-[#050B18] dark:text-white"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-[#E2E8F0] mb-1">
                  Department Desk Label
                </label>
                <input
                  type="text"
                  required
                  minLength={3}
                  maxLength={140}
                  value={departmentDesk}
                  onChange={(e) => setDepartmentDesk(e.target.value)}
                  className="w-full min-h-[42px] rounded-xl bg-white dark:bg-[#050B18] border border-slate-300 dark:border-white/15 px-3 text-sm text-[#050B18] dark:text-white"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-[#E2E8F0] mb-1">
                  Additional Line Label (Optional)
                </label>
                <input
                  type="text"
                  maxLength={80}
                  value={additionalLabel}
                  onChange={(e) => setAdditionalLabel(e.target.value)}
                  placeholder="e.g., Proctor Office"
                  className="w-full min-h-[42px] rounded-xl bg-white dark:bg-[#050B18] border border-slate-300 dark:border-white/15 px-3 text-sm text-[#050B18] dark:text-white"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-[#E2E8F0] mb-1">
                  Additional Line Number (Optional)
                </label>
                <input
                  type="text"
                  maxLength={40}
                  value={additionalNumber}
                  onChange={(e) => setAdditionalNumber(e.target.value)}
                  placeholder="+92-5822-XXXXXX"
                  className="w-full min-h-[42px] rounded-xl bg-white dark:bg-[#050B18] border border-slate-300 dark:border-white/15 px-3 font-mono text-sm text-[#050B18] dark:text-white"
                />
              </div>
              <div className="flex items-end">
                <button
                  type="submit"
                  disabled={savingHelpline}
                  className="w-full min-h-[40px] inline-flex items-center justify-center gap-1.5 rounded-xl bg-[#E11D48] text-white text-xs font-semibold hover:bg-[#BE123C] disabled:opacity-50"
                >
                  <Save className="w-3.5 h-3.5" />
                  {savingHelpline ? 'Saving...' : 'Update Helpline Numbers'}
                </button>
              </div>
            </form>
          )}
        </div>
      </div>

      {/* 3. Vision (6 Core Pillars from PDF Page 2) */}
      <div className="space-y-4">
        <h2 className="text-xl sm:text-2xl font-display font-bold text-[#050B18] dark:text-white">
          Society Vision
        </h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {SOCIETY_VISION.map((item, idx) => (
            <div key={item.id} className="glass-panel rounded-2xl p-5 space-y-2">
              <p className="text-xs font-mono font-bold text-[#9A6B16] dark:text-[#E5C67E]">
                0{idx + 1}.
              </p>
              <h3 className="text-base font-bold text-[#050B18] dark:text-white">{item.title}</h3>
              <p className="text-sm text-slate-700 dark:text-[#CBD5E1] leading-relaxed">
                {item.description}
              </p>
            </div>
          ))}
        </div>
      </div>

      {/* 4. Declaration / Code of Conduct (4 Core Rules + Interactive Student Pledge) */}
      <div className="glass-executive rounded-3xl p-6 sm:p-8 space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <p className="text-xs font-semibold text-[#E11D48] dark:text-[#FB7185]">
              Mandatory Member Code of Conduct
            </p>
            <h2 className="text-xl sm:text-2xl font-display font-bold text-[#050B18] dark:text-white mt-0.5">
              EBLITE Official Declaration
            </h2>
          </div>
          {pledgeSigned && (
            <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-600 dark:text-emerald-400">
              <CheckCircle2 className="w-4 h-4" />
              Pledge Signed (<span className="font-mono">{activeProfile?.pledgeSignedAt}</span>)
            </span>
          )}
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {SOCIETY_DECLARATION.map((rule) => (
            <div
              key={rule.number}
              className="rounded-2xl bg-slate-50 dark:bg-[#050B18]/75 border border-slate-200 dark:border-white/10 p-4 space-y-1.5"
            >
              <h3 className="text-sm font-bold text-[#050B18] dark:text-white">
                <span className="font-mono text-[#9A6B16] dark:text-[#E5C67E] mr-1">
                  {rule.number}.
                </span>
                {rule.title}
              </h3>
              <p className="text-sm text-slate-700 dark:text-[#CBD5E1] leading-relaxed">
                {rule.text}
              </p>
            </div>
          ))}
        </div>

        <div className="pt-4 border-t border-slate-200 dark:border-white/10 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <label className="flex items-start gap-3 cursor-pointer text-sm text-slate-700 dark:text-[#CBD5E1]">
            <input
              type="checkbox"
              checked={pledgeChecked || pledgeSigned}
              disabled={pledgeSigned}
              onChange={(e) => setPledgeChecked(e.target.checked)}
              className="mt-1 h-4 w-4 rounded border-slate-300 text-[#050B18] focus:ring-[#E5C67E]"
            />
            <span>
              I solemnly pledge to uphold strict neutrality, refrain from strikes or agitations, protect campus harmony, and abide by all UAJK &amp; EBLITE Society regulations.
            </span>
          </label>

          <button
            type="button"
            disabled={pledgeSigned || !pledgeChecked || signingPledge}
            onClick={() => void handlePledge()}
            className="min-h-[46px] inline-flex items-center justify-center gap-2 rounded-xl bg-[#050B18] dark:bg-[#E5C67E] px-5 text-sm font-bold text-white dark:text-[#050B18] hover:opacity-90 disabled:opacity-50 transition-opacity whitespace-nowrap shrink-0"
          >
            <ShieldCheck className="w-4 h-4" />
            {pledgeSigned
              ? 'Student Pledge Verified'
              : signingPledge
                ? 'Recording Pledge...'
                : 'Sign Student Pledge'}
          </button>
        </div>
      </div>

      {/* 5. Complete Organizer Hierarchy (Dynamic Official Slots — Real Appointed Users Only) */}
      <div className="space-y-6">
        <div className="flex items-center justify-between gap-3">
          <div>
            <h2 className="text-xl sm:text-2xl font-display font-bold text-[#050B18] dark:text-white">
              Official Organizer Hierarchy ({appointedCount} / {DIRECTORY_SLOTS.length} Appointed)
            </h2>
            <p className="text-sm text-slate-700 dark:text-[#CBD5E1] mt-0.5">
              All {DIRECTORY_SLOTS.length} leadership positions across Executive Cabinet, Society Mentor, Finance, Secretariat, Junior Core (2025 &amp; 2026), and Team Production House (12 slots) are populated strictly from appointed registered members.
            </p>
          </div>
          <Users className="w-6 h-6 text-[#9A6B16] dark:text-[#E5C67E] shrink-0 hidden sm:block" />
        </div>

        <div className="space-y-8">
          {GROUPS.map((group) => {
            const slots = DIRECTORY_SLOTS.filter((s) => s.group === group.key);
            const isExecGroup = group.key === 'Executive';
            return (
              <div key={group.key} className="space-y-3">
                <div className="flex flex-col sm:flex-row sm:items-baseline justify-between gap-1 border-b border-slate-200 dark:border-white/10 pb-2">
                  <h3 className="text-lg font-bold text-[#050B18] dark:text-white">
                    {group.title}
                  </h3>
                  <span className="text-xs text-slate-600 dark:text-[#CBD5E1]">
                    {group.subtitle}
                  </span>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                  {slots.map((slot: DirectorySlot) => {
                    const appt = resolveSlotAppointment(slot);
                    const canVacateThisSlot = Boolean(appt && canManageRoleSlot(slot));
                    const slotAvatarSrc = appt
                      ? resolveMemberAvatar(appt.userId, appt.photoURL)
                      : '';
                    return (
                      <div
                        key={slot.slotId}
                        className={`${
                          isExecGroup ? 'glass-executive' : 'glass-panel'
                        } rounded-2xl p-4 flex flex-col justify-between gap-3`}
                      >
                        <div className="space-y-2.5">
                          <div className="flex items-center justify-between gap-2 text-xs">
                            <span className="font-bold text-[#9A6B16] dark:text-[#E5C67E]">
                              {slot.roleTitle}
                            </span>
                            <span className="font-mono text-slate-600 dark:text-[#CBD5E1]">
                              {appt?.department || slot.sessionTarget}
                            </span>
                          </div>

                          {appt ? (
                            <div className="flex items-center gap-3 min-w-0">
                              <MemberAvatar
                                src={slotAvatarSrc}
                                name={appt.studentName}
                                size="md"
                                variant={isExecGroup ? 'executive' : 'organizer'}
                              />
                              <div className="min-w-0">
                                <p className="text-base font-bold text-[#050B18] dark:text-white flex items-center gap-1.5 truncate">
                                  <UserCheck className="w-4 h-4 text-emerald-500 shrink-0" />
                                  <span className="truncate">{appt.studentName}</span>
                                </p>
                                {(appt.rollNumber || appt.sessionSpan) && (
                                  <p className="text-xs font-mono text-slate-600 dark:text-[#CBD5E1] mt-0.5 tabular-nums truncate">
                                    {appt.rollNumber}
                                    {appt.sessionSpan ? ` · Session ${appt.sessionSpan}` : ''}
                                  </p>
                                )}
                              </div>
                            </div>
                          ) : (
                            <div className="flex items-center gap-3 min-w-0">
                              <MemberAvatar size="md" variant="open" />
                              <p className="text-sm font-medium text-slate-500 dark:text-[#CBD5E1]/70 italic">
                                Position Open — Awaiting Executive Appointment
                              </p>
                            </div>
                          )}

                          <p className="text-xs text-slate-700 dark:text-[#CBD5E1] leading-relaxed">
                            {slot.focus}
                          </p>
                        </div>

                        {canVacateThisSlot && (
                          <div className="pt-2 border-t border-slate-200 dark:border-white/10 flex justify-end">
                            <button
                              type="button"
                              onClick={() => void vacateDirectorySlot(slot)}
                              className="min-h-[34px] inline-flex items-center gap-1 px-2.5 rounded-lg text-xs font-semibold text-[#E11D48] dark:text-[#FB7185] hover:bg-[#E11D48]/15"
                            >
                              <UserMinus className="w-3.5 h-3.5" />
                              Vacate Slot
                            </button>
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
};
