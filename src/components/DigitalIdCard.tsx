import React, { useEffect, useMemo, useRef, useState } from 'react';
import { QRCodeSVG } from 'qrcode.react';
import {
  AlertTriangle,
  Camera,
  CheckCircle2,
  Clock,
  CreditCard,
  KeyRound,
  Lock,
  RotateCcw,
  ShieldCheck,
  Trash2,
  X,
  XCircle,
} from 'lucide-react';
import { useGateway } from '../context/GatewayContext';
import { EBLITE_LOGO_URL } from '../data/societyData';
import {
  compressAvatarImage,
  formatCnicInput,
  isValidCnic,
  maskCnic,
  parseSessionFromRollNumber,
} from '../lib/localStore';
import { formatRequestedRole } from '../lib/roleHelpers';
import type { Department, RequestedExecRole } from '../types';
import { MemberAvatar } from './MemberAvatar';

export const DigitalIdCard: React.FC = () => {
  const {
    user,
    profile,
    cachedProfile,
    cnicVerification,
    myRoleRequest,
    userRole,
    isAdmin,
    memberAvatars,
    resolveMemberAvatar,
    uploadMemberAvatar,
    removeMemberAvatar,
    saveStudentId,
    submitCnicVerification,
    deleteAccountPermanently,
    openAuthModal,
    showToast,
  } = useGateway();

  const activeProfile = profile ?? cachedProfile;

  const [studentName, setStudentName] = useState(
    activeProfile?.studentName || user?.displayName || ''
  );
  const [rollNumber, setRollNumber] = useState(activeProfile?.rollNumber || '');
  const [department, setDepartment] = useState<Department>(
    (activeProfile?.department as Department) || 'EE'
  );
  const [saving, setSaving] = useState(false);
  const [uploadingAvatar, setUploadingAvatar] = useState(false);
  const [removingAvatar, setRemovingAvatar] = useState(false);

  // Executive & Society Mentor CNIC Request (Super Admin Approval Required)
  const [cnicInput, setCnicInput] = useState('');
  const [requestedExecRole, setRequestedExecRole] = useState<RequestedExecRole>(
    userRole === 'Vice President'
      ? 'Vice President'
      : userRole === 'Supervisor'
        ? 'Supervisor'
        : userRole === 'Mentor'
          ? 'societyMentor'
          : 'President'
  );
  const [verifyingCnic, setVerifyingCnic] = useState(false);

  // Permanent Account Deletion modal state
  const [deleteModalOpen, setDeleteModalOpen] = useState(false);
  const [deleteConfirmText, setDeleteConfirmText] = useState('');
  const [deletePassword, setDeletePassword] = useState('');
  const [deleting, setDeleting] = useState(false);
  const isPasswordAccount = Boolean(
    user?.providerData.some((p) => p.providerId === 'password')
  );

  useEffect(() => {
    if (activeProfile) {
      if (activeProfile.studentName) setStudentName(activeProfile.studentName);
      if (activeProfile.rollNumber) setRollNumber(activeProfile.rollNumber);
      if (activeProfile.department === 'EE' || activeProfile.department === 'BMET') {
        setDepartment(activeProfile.department);
      }
    }
  }, [activeProfile]);

  useEffect(() => {
    if (cnicVerification?.requestedRole) {
      setRequestedExecRole(cnicVerification.requestedRole);
    }
  }, [cnicVerification]);

  // 3D Tilt state
  const cardRef = useRef<HTMLDivElement | null>(null);
  const [tilt, setTilt] = useState({ rotateX: 0, rotateY: 0, glareX: 50, glareY: 50 });

  const parsedRoll = useMemo(() => parseSessionFromRollNumber(rollNumber), [rollNumber]);

  const handleRollChange = (val: string) => {
    const upper = val.toUpperCase();
    setRollNumber(upper);
    const parsed = parseSessionFromRollNumber(upper);
    if (parsed.detectedDepartment) {
      setDepartment(parsed.detectedDepartment);
    }
  };

  const handleDepartmentChange = (dept: Department) => {
    setDepartment(dept);
    const match = rollNumber.trim().toUpperCase().match(/^(\d{2})-(EE|BMET)-(\d{1,4})$/);
    if (match) {
      setRollNumber(`${match[1]}-${dept}-${match[3]}`);
    }
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const el = cardRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const px = (e.clientX - rect.left) / rect.width;
    const py = (e.clientY - rect.top) / rect.height;
    setTilt({
      rotateX: (0.5 - py) * 18,
      rotateY: (px - 0.5) * 18,
      glareX: px * 100,
      glareY: py * 100,
    });
  };

  const resetTilt = () => {
    setTilt({ rotateX: 0, rotateY: 0, glareX: 50, glareY: 50 });
  };

  const handleSubmitId = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      await saveStudentId({ studentName, rollNumber, department });
    } finally {
      setSaving(false);
    }
  };

  const handleAvatarFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    if (!user) {
      openAuthModal('signin');
      return;
    }
    setUploadingAvatar(true);
    try {
      const compressed = await compressAvatarImage(file);
      await uploadMemberAvatar(user.uid, compressed);
    } catch (err) {
      showToast(
        err instanceof Error ? err.message : 'Could not process the selected profile picture.',
        'error'
      );
    } finally {
      setUploadingAvatar(false);
    }
  };

  const handleRemoveOwnAvatar = async () => {
    if (!user) return;
    setRemovingAvatar(true);
    try {
      await removeMemberAvatar(user.uid);
    } finally {
      setRemovingAvatar(false);
    }
  };

  const handleSubmitCnic = async (e: React.FormEvent) => {
    e.preventDefault();
    setVerifyingCnic(true);
    try {
      await submitCnicVerification({
        cnic: cnicInput,
        requestedRole: requestedExecRole,
      });
      setCnicInput('');
    } finally {
      setVerifyingCnic(false);
    }
  };

  const handleConfirmDeleteAccount = async (e: React.FormEvent) => {
    e.preventDefault();
    if (deleteConfirmText.trim().toUpperCase() !== 'DELETE') return;
    if (isPasswordAccount && !deletePassword.trim()) return;
    setDeleting(true);
    try {
      const ok = await deleteAccountPermanently(
        isPasswordAccount ? deletePassword : undefined
      );
      if (ok) {
        setDeleteModalOpen(false);
        setDeleteConfirmText('');
        setDeletePassword('');
        setStudentName('');
        setRollNumber('');
        setCnicInput('');
      }
    } finally {
      setDeleting(false);
    }
  };

  const displayName = studentName.trim() || activeProfile?.studentName || 'Your Name';
  const displayRoll = rollNumber.trim().toUpperCase() || '24-EE-00';
  const displaySession = parsedRoll.sessionSpan || activeProfile?.sessionSpan || 'Auto-computed';
  const deptFullName =
    department === 'BMET' ? 'Biomedical Engineering Technology' : 'Electrical Engineering';

  const qrPayload = JSON.stringify({
    org: 'EBLITE-UAJK',
    name: displayName,
    roll: displayRoll,
    dept: department,
    session: displaySession,
    role: userRole,
  });

  const maskedCnic =
    myRoleRequest?.maskedCnic || (cnicVerification?.cnic ? maskCnic(cnicVerification.cnic) : '');

  const isExecutiveVerified =
    isAdmin && Boolean(cnicVerification?.status === 'verified' || profile?.cnicVerified);
  const isRequestPending =
    myRoleRequest?.status === 'pending' ||
    (!myRoleRequest && cnicVerification?.status === 'pending');
  const isRequestRejected = myRoleRequest?.status === 'rejected' && !isAdmin;

  const ownAvatarUid = user?.uid ?? activeProfile?.uid;
  const ownAvatarSrc = resolveMemberAvatar(
    ownAvatarUid,
    activeProfile?.photoURL || user?.photoURL || ''
  );
  const hasCustomAvatar = Boolean(user?.uid && memberAvatars[user.uid]);

  return (
    <section className="mx-auto max-w-6xl px-4 sm:px-6 py-6 space-y-8">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
        <div>
          <p className="text-xs font-semibold text-[#9A6B16] dark:text-[#E5C67E]">
            UAJK Society Credentials · Profile &amp; Account Settings
          </p>
          <h1 className="text-2xl sm:text-3xl font-display font-bold tracking-tight text-[#050B18] dark:text-white mt-1">
            3D Digital ID &amp; Profile Settings
          </h1>
        </div>
        {!user && (
          <button
            type="button"
            onClick={() => openAuthModal('signin')}
            className="min-h-[44px] inline-flex items-center justify-center gap-2 rounded-xl bg-[#050B18] dark:bg-white px-4 py-2.5 text-sm font-bold text-white dark:text-[#050B18] hover:opacity-90 transition-opacity whitespace-nowrap shrink-0"
          >
            Sign In / Create Account
          </button>
        )}
      </div>

      {/* Row 1: 3D Digital ID Card + Credential Builder */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <div className="lg:col-span-7 space-y-3">
          <div className="perspective-1200">
            <div
              ref={cardRef}
              onPointerMove={handlePointerMove}
              onPointerLeave={resetTilt}
              style={{
                transform: `rotateX(${tilt.rotateX}deg) rotateY(${tilt.rotateY}deg)`,
                transition: 'transform 180ms cubic-bezier(0.16, 1, 0.3, 1)',
              }}
              className="preserve-3d relative overflow-hidden rounded-3xl bg-gradient-to-br from-[#070E1F] via-[#0F1D3A]/95 to-[#050B18] text-white p-6 sm:p-7 shadow-2xl border border-[#E5C67E]/40 select-none"
            >
              <div
                aria-hidden="true"
                style={{
                  background: `radial-gradient(circle at ${tilt.glareX}% ${tilt.glareY}%, rgba(229,198,126,0.22), rgba(203,213,225,0.10) 35%, transparent 62%)`,
                }}
                className="pointer-events-none absolute inset-0"
              />
              <div
                aria-hidden="true"
                className="pointer-events-none absolute -bottom-24 -right-24 w-64 h-64 rounded-full bg-[#E11D48]/14 blur-3xl"
              />

              <div className="relative z-10 flex items-center justify-between gap-4 pb-5 border-b border-white/12">
                <div className="flex items-center gap-3 min-w-0">
                  <img
                    src={EBLITE_LOGO_URL}
                    alt="EBLITE Society Crest"
                    referrerPolicy="no-referrer"
                    className="w-12 h-12 rounded-2xl object-cover bg-[#050B18] ring-1 ring-[#E5C67E]/55 shrink-0"
                  />
                  <div className="min-w-0">
                    <p className="text-xs font-medium text-[#E5C67E] truncate">
                      University of Azad Jammu &amp; Kashmir
                    </p>
                    <p className="text-lg font-display font-bold tracking-tight text-white truncate">
                      EBLITE Society
                    </p>
                  </div>
                </div>
                <div className="text-right shrink-0">
                  <p className="text-xs text-[#CBD5E1]">Society Role</p>
                  <p
                    className={`text-sm font-bold ${
                      userRole !== 'Member' ? 'text-[#E5C67E]' : 'text-white'
                    }`}
                  >
                    {userRole}
                  </p>
                </div>
              </div>

              <div className="relative z-10 mt-6 grid grid-cols-1 sm:grid-cols-12 gap-5 items-center">
                <div className="sm:col-span-8 space-y-4">
                  <div className="flex items-center gap-3.5 min-w-0">
                    <MemberAvatar
                      src={ownAvatarSrc}
                      name={displayName}
                      size="md"
                      variant={userRole !== 'Member' ? 'executive' : 'organizer'}
                    />
                    <div className="min-w-0">
                      <p className="text-xs text-[#CBD5E1]">Cardholder Name</p>
                      <p className="text-xl sm:text-2xl font-display font-bold tracking-tight text-white truncate">
                        {displayName}
                      </p>
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <p className="text-xs text-[#CBD5E1]">Roll Number</p>
                      <p className="text-base font-mono font-bold tabular-nums tracking-tight text-white">
                        {displayRoll}
                      </p>
                    </div>
                    <div>
                      <p className="text-xs text-[#CBD5E1]">Department</p>
                      <p className="text-base font-semibold text-white">{department}</p>
                    </div>
                  </div>

                  <div className="pt-1">
                    <p className="text-xs text-[#CBD5E1]">Academic Program &amp; Session</p>
                    <p className="text-sm font-medium text-white/95">{deptFullName}</p>
                    <p className="text-sm font-mono font-bold text-[#E5C67E] tabular-nums mt-0.5">
                      Session: {displaySession}
                    </p>
                  </div>
                </div>

                <div className="sm:col-span-4 flex flex-col items-center justify-center">
                  <div className="rounded-2xl bg-white p-3 shadow-xl ring-2 ring-[#E5C67E]/40">
                    <QRCodeSVG
                      value={qrPayload}
                      size={116}
                      level="M"
                      fgColor="#050B18"
                      bgColor="#FFFFFF"
                    />
                  </div>
                  <p className="mt-2 text-[13px] font-mono font-semibold text-[#E2E8F0] tracking-tight">
                    ID · {displayRoll}
                  </p>
                </div>
              </div>

              <div className="relative z-10 mt-6 pt-4 border-t border-white/12 flex flex-wrap items-center justify-between gap-2 text-xs text-[#CBD5E1]">
                <span>Electrical &amp; Biomedical Leaders in Innovation, Technology &amp; Engineering</span>
                <span className="font-semibold text-white inline-flex items-center gap-1">
                  <ShieldCheck className="w-3.5 h-3.5 text-[#E5C67E]" />
                  {activeProfile?.rollNumber ? 'Synced' : 'Not Saved Yet'}
                </span>
              </div>
            </div>
          </div>

          <div className="flex items-center justify-between text-xs text-slate-600 dark:text-[#CBD5E1] px-1">
            <span>Move pointer or drag across the card for 3D glass inspection.</span>
            <button
              type="button"
              onClick={resetTilt}
              className="inline-flex items-center gap-1 text-[#9A6B16] dark:text-[#E5C67E] hover:underline font-semibold"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              Reset Angle
            </button>
          </div>
        </div>

        <form
          onSubmit={handleSubmitId}
          className="lg:col-span-5 glass-panel rounded-2xl p-5 sm:p-6 space-y-5"
        >
          <div className="flex items-center gap-2.5">
            <CreditCard className="w-5 h-5 text-[#9A6B16] dark:text-[#E5C67E]" />
            <h2 className="text-lg font-display font-bold text-[#050B18] dark:text-white">
              Student ID Credentials
            </h2>
          </div>

          {/* Profile Picture (Avatar) Upload Strip */}
          <div className="rounded-2xl bg-slate-50/90 dark:bg-[#050B18]/75 border border-slate-200 dark:border-[#E5C67E]/30 p-3.5 flex items-center gap-3.5">
            <MemberAvatar
              src={ownAvatarSrc}
              name={displayName}
              size="lg"
              variant={userRole !== 'Member' ? 'executive' : 'organizer'}
            />
            <div className="min-w-0 flex-1 space-y-2">
              <div>
                <p className="text-xs font-bold text-[#050B18] dark:text-white">
                  Profile Picture (Avatar)
                </p>
                <p className="text-[12px] text-slate-600 dark:text-[#CBD5E1]">
                  PNG or JPG · Auto-compressed under 150KB
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                {user ? (
                  <label
                    className={`min-h-[36px] inline-flex items-center gap-1.5 rounded-xl bg-[#050B18] dark:bg-[#E5C67E] px-3 text-xs font-bold text-white dark:text-[#050B18] hover:opacity-90 transition-opacity cursor-pointer ${
                      uploadingAvatar ? 'opacity-60 pointer-events-none' : ''
                    }`}
                  >
                    <Camera className="w-3.5 h-3.5" />
                    {uploadingAvatar
                      ? 'Compressing...'
                      : hasCustomAvatar
                        ? 'Change Photo'
                        : 'Upload Photo'}
                    <input
                      type="file"
                      accept="image/png,image/jpeg,image/webp"
                      disabled={uploadingAvatar}
                      onChange={(e) => void handleAvatarFileChange(e)}
                      className="hidden"
                    />
                  </label>
                ) : (
                  <button
                    type="button"
                    onClick={() => openAuthModal('signin')}
                    className="min-h-[36px] inline-flex items-center gap-1.5 rounded-xl bg-[#050B18] dark:bg-[#E5C67E] px-3 text-xs font-bold text-white dark:text-[#050B18] hover:opacity-90"
                  >
                    <Camera className="w-3.5 h-3.5" />
                    Sign In to Upload
                  </button>
                )}

                {hasCustomAvatar && (
                  <button
                    type="button"
                    disabled={removingAvatar}
                    onClick={() => void handleRemoveOwnAvatar()}
                    className="min-h-[36px] inline-flex items-center gap-1 rounded-xl border border-slate-300 dark:border-white/20 px-2.5 text-xs font-semibold text-slate-700 dark:text-[#E2E8F0] hover:bg-slate-100 dark:hover:bg-white/10 disabled:opacity-50"
                  >
                    <Trash2 className="w-3.5 h-3.5 text-[#E11D48] dark:text-[#FB7185]" />
                    {removingAvatar ? 'Removing...' : 'Remove'}
                  </button>
                )}
              </div>
            </div>
          </div>

          <div className="space-y-4">
            <div>
              <label
                htmlFor="student-name"
                className="block text-xs font-semibold text-slate-700 dark:text-[#CBD5E1] mb-1.5"
              >
                Full Student Name
              </label>
              <input
                id="student-name"
                type="text"
                required
                maxLength={100}
                value={studentName}
                onChange={(e) => setStudentName(e.target.value)}
                placeholder="Enter your full name"
                className="w-full min-h-[44px] rounded-xl bg-white dark:bg-[#050B18]/85 border border-slate-300 dark:border-white/15 px-3.5 text-sm text-[#050B18] dark:text-white placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-[#E5C67E]/70"
              />
            </div>

            <div>
              <label
                htmlFor="roll-number"
                className="block text-xs font-semibold text-slate-700 dark:text-[#CBD5E1] mb-1.5"
              >
                University Roll Number
              </label>
              <input
                id="roll-number"
                type="text"
                required
                maxLength={32}
                value={rollNumber}
                onChange={(e) => handleRollChange(e.target.value)}
                placeholder="e.g., 24-EE-31 or 24-BMET-15"
                className="w-full min-h-[44px] rounded-xl bg-white dark:bg-[#050B18]/85 border border-slate-300 dark:border-white/15 px-3.5 font-mono text-sm text-[#050B18] dark:text-white placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-[#E5C67E]/70"
              />
              <p className="mt-1.5 text-xs text-slate-600 dark:text-[#CBD5E1]">
                {parsedRoll.sessionSpan ? (
                  <span className="font-mono text-[#9A6B16] dark:text-[#E5C67E] font-semibold tabular-nums">
                    Auto-detected 4-Year Span: Session {parsedRoll.sessionSpan}
                    {!parsedRoll.isValid && ' — finish format YY-EE-NN or YY-BMET-NN'}
                  </span>
                ) : (
                  'Enter format YY-EE-NN or YY-BMET-NN to auto-compute your 4-year academic session.'
                )}
              </p>
            </div>

            <div>
              <span className="block text-xs font-semibold text-slate-700 dark:text-[#CBD5E1] mb-1.5">
                Department
              </span>
              <div className="grid grid-cols-2 gap-2 p-1 rounded-xl bg-slate-100 dark:bg-[#050B18]/85 border border-slate-200 dark:border-white/12">
                {(['EE', 'BMET'] as const).map((dept) => (
                  <button
                    key={dept}
                    type="button"
                    onClick={() => handleDepartmentChange(dept)}
                    className={`min-h-[44px] rounded-lg text-sm font-semibold transition-colors ${
                      department === dept
                        ? 'bg-[#050B18] dark:bg-[#E5C67E] text-white dark:text-[#050B18] shadow-sm'
                        : 'text-slate-700 dark:text-[#CBD5E1] hover:text-[#050B18] dark:hover:text-white'
                    }`}
                  >
                    {dept === 'EE' ? 'EE (Electrical)' : 'BMET (Biomedical)'}
                  </button>
                ))}
              </div>
            </div>
          </div>

          <button
            type="submit"
            disabled={saving || !parsedRoll.isValid}
            className="w-full min-h-[48px] inline-flex items-center justify-center gap-2 rounded-xl bg-[#050B18] dark:bg-white px-4 py-3 text-sm font-bold text-white dark:text-[#050B18] hover:opacity-90 disabled:opacity-50 disabled:cursor-not-allowed transition-opacity"
          >
            <CheckCircle2 className="w-4 h-4" />
            {saving ? 'Saving Credentials...' : 'Save & Lock Digital Student ID'}
          </button>
        </form>
      </div>

      {/* Row 2: Executive Role Request (Super Admin Approval) & Permanent Account Deletion */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <form
          onSubmit={handleSubmitCnic}
          className="lg:col-span-7 glass-executive rounded-2xl p-6 space-y-4"
        >
          <div className="flex items-start gap-3">
            <div className="w-10 h-10 rounded-xl bg-[#E5C67E]/15 text-[#9A6B16] dark:text-[#E5C67E] border border-[#E5C67E]/35 flex items-center justify-center shrink-0">
              <KeyRound className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-base sm:text-lg font-display font-bold text-[#050B18] dark:text-white">
                Executive Role Request &amp; CNIC Verification
              </h2>
              <p className="text-xs text-slate-700 dark:text-[#CBD5E1] mt-1 leading-relaxed">
                Optional for general members. Submit your private 13-digit CNIC to request the President, Vice President, Supervisor (Teacher), or Society Mentor role. All role claims require explicit Super Admin approval before activation.
              </p>
            </div>
          </div>

          {isExecutiveVerified && (
            <div className="rounded-xl bg-emerald-500/12 border border-emerald-500/35 p-4 space-y-1">
              <p className="text-sm font-bold text-emerald-700 dark:text-emerald-300 inline-flex items-center gap-1.5">
                <ShieldCheck className="w-4 h-4" />
                Active Role Verified: {formatRequestedRole(userRole)}
              </p>
              <p className="text-xs text-slate-700 dark:text-[#CBD5E1] font-mono">
                CNIC on file: {maskedCnic || 'Verified'} ·{' '}
                {userRole === 'Supervisor'
                  ? 'Supervisor Audit & Approval Portal unlocked in Budget Hub.'
                  : userRole === 'Mentor'
                    ? 'Mentor Performance Oversight & Audit Reports unlocked in Directory.'
                    : 'Executive Budget Hub & Organizer Assignment Panel unlocked.'}
              </p>
            </div>
          )}

          {isRequestPending && (
            <div className="rounded-xl bg-amber-500/12 border border-amber-500/40 p-4 space-y-1">
              <p className="text-sm font-bold text-amber-800 dark:text-amber-300 inline-flex items-center gap-1.5">
                <Clock className="w-4 h-4 shrink-0" />
                Request Sent — Waiting for Super Admin approval.
              </p>
              <p className="text-xs text-slate-700 dark:text-[#E2E8F0]">
                Requested Role:{' '}
                <strong className="text-[#050B18] dark:text-white">
                  {formatRequestedRole(myRoleRequest?.requestedRole || cnicVerification?.requestedRole)}
                </strong>{' '}
                · Masked CNIC:{' '}
                <span className="font-mono font-semibold text-[#9A6B16] dark:text-[#E5C67E]">
                  {maskedCnic}
                </span>
              </p>
            </div>
          )}

          {isRequestRejected && (
            <div className="rounded-xl bg-[#E11D48]/12 border border-[#E11D48]/40 p-4 space-y-1">
              <p className="text-sm font-bold text-[#E11D48] dark:text-[#FB7185] inline-flex items-center gap-1.5">
                <XCircle className="w-4 h-4 shrink-0" />
                Request Rejected
              </p>
              <p className="text-xs text-slate-700 dark:text-[#E2E8F0]">
                Your request for{' '}
                <strong className="text-[#050B18] dark:text-white">
                  {formatRequestedRole(myRoleRequest?.requestedRole)}
                </strong>{' '}
                was not approved by the Super Admin. You remain a regular society member and may submit a corrected request below if needed.
              </p>
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label
                htmlFor="cnic-number"
                className="block text-xs font-semibold text-slate-700 dark:text-[#CBD5E1] mb-1.5"
              >
                CNIC Number (Private)
              </label>
              <input
                id="cnic-number"
                type="text"
                inputMode="numeric"
                maxLength={15}
                value={cnicInput}
                onChange={(e) => setCnicInput(formatCnicInput(e.target.value))}
                placeholder={maskedCnic || 'XXXXX-XXXXXXX-X'}
                className="w-full min-h-[44px] rounded-xl bg-white dark:bg-[#050B18]/85 border border-slate-300 dark:border-[#E5C67E]/35 px-3.5 font-mono text-sm text-[#050B18] dark:text-white placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-[#E5C67E]"
              />
            </div>

            <div>
              <label
                htmlFor="exec-role-select"
                className="block text-xs font-semibold text-slate-700 dark:text-[#CBD5E1] mb-1.5"
              >
                Executive Role to Request
              </label>
              <select
                id="exec-role-select"
                value={requestedExecRole}
                onChange={(e) => setRequestedExecRole(e.target.value as RequestedExecRole)}
                className="w-full min-h-[44px] rounded-xl bg-white dark:bg-[#050B18]/85 border border-slate-300 dark:border-[#E5C67E]/35 px-3 text-sm text-[#050B18] dark:text-white focus:outline-none focus:ring-2 focus:ring-[#E5C67E]"
              >
                <option value="President">President</option>
                <option value="Vice President">Vice President</option>
                <option value="Supervisor">Supervisor (Teacher)</option>
                <option value="societyMentor">Society Mentor</option>
              </select>
            </div>
          </div>

          {requestedExecRole === 'societyMentor' && (
            <div className="rounded-xl border border-[#E5C67E]/45 bg-[#E5C67E]/12 px-4 py-3 text-xs text-[#050B18] dark:text-[#F1F5F9] leading-relaxed">
              <strong className="text-[#9A6B16] dark:text-[#E5C67E]">Single-Slot Oversight Role:</strong>{' '}
              Society Mentor has a strict 1-slot capacity and requires explicit Super Admin approval. Submitting this request only creates a pending application and never grants Mentor access or a directory appointment automatically.
            </div>
          )}

          <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
            <span className="text-xs text-slate-600 dark:text-[#CBD5E1] inline-flex items-center gap-1.5">
              <Lock className="w-3.5 h-3.5 text-[#9A6B16] dark:text-[#E5C67E]" />
              Stored privately · Requires Super Admin approval
            </span>
            <button
              type="submit"
              disabled={!user || !isValidCnic(cnicInput) || verifyingCnic}
              className="min-h-[44px] inline-flex items-center justify-center gap-2 rounded-xl bg-[#050B18] dark:bg-[#E5C67E] px-5 text-sm font-bold text-white dark:text-[#050B18] hover:opacity-90 disabled:opacity-50 transition-opacity whitespace-nowrap"
            >
              <ShieldCheck className="w-4 h-4" />
              {verifyingCnic
                ? 'Submitting Request...'
                : isRequestRejected
                  ? 'Resubmit Request for Approval'
                  : isRequestPending
                    ? 'Update Pending Request'
                    : 'Submit Role Request'}
            </button>
          </div>
        </form>

        {/* Danger Zone: Permanent Account Deletion */}
        <div className="lg:col-span-5 glass-panel rounded-2xl p-6 space-y-4 border-[#E11D48]/35 dark:border-[#E11D48]/40">
          <div className="flex items-start gap-3">
            <div className="w-10 h-10 rounded-xl bg-[#E11D48]/15 text-[#E11D48] dark:text-[#FB7185] border border-[#E11D48]/30 flex items-center justify-center shrink-0">
              <AlertTriangle className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-base sm:text-lg font-display font-bold text-[#E11D48] dark:text-[#FB7185]">
                Account Privacy &amp; Deletion
              </h2>
              <p className="text-xs text-slate-700 dark:text-[#CBD5E1] mt-1 leading-relaxed">
                Permanently erase your user account, 3D Digital Student ID, CNIC record, event registrations, VIP QR passes, and cached local session data. This action cannot be undone.
              </p>
            </div>
          </div>

          {user ? (
            <div className="space-y-3 pt-1">
              <div className="rounded-xl bg-slate-100 dark:bg-[#050B18]/80 border border-slate-200 dark:border-white/12 px-3.5 py-2.5 text-xs text-slate-700 dark:text-[#CBD5E1]">
                Signed in as <strong className="text-[#050B18] dark:text-white">{user.email}</strong>
              </div>
              <button
                type="button"
                onClick={() => setDeleteModalOpen(true)}
                className="w-full min-h-[46px] inline-flex items-center justify-center gap-2 rounded-xl bg-[#E11D48] px-4 text-sm font-semibold text-white hover:bg-[#BE123C] transition-colors"
              >
                <Trash2 className="w-4 h-4" />
                Delete Account Permanently
              </button>
            </div>
          ) : (
            <p className="text-xs text-slate-600 dark:text-[#CBD5E1]">
              Sign in with Google to manage or permanently delete your cloud account.
            </p>
          )}
        </div>
      </div>

      {/* Confirmation Dialog for Permanent Account Deletion */}
      {deleteModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 backdrop-blur-sm p-4">
          <form
            onSubmit={handleConfirmDeleteAccount}
            className="w-full max-w-md rounded-3xl bg-white dark:bg-[#0A1326] border border-[#E11D48]/50 p-6 shadow-2xl space-y-4"
          >
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-center gap-2.5 text-[#E11D48] dark:text-[#FB7185]">
                <AlertTriangle className="w-5 h-5 shrink-0" />
                <h3 className="text-lg font-bold">Delete Account Permanently?</h3>
              </div>
              <button
                type="button"
                onClick={() => {
                  setDeleteModalOpen(false);
                  setDeleteConfirmText('');
                  setDeletePassword('');
                }}
                className="min-h-[40px] min-w-[40px] inline-flex items-center justify-center rounded-xl text-slate-600 dark:text-[#E2E8F0] hover:bg-slate-100 dark:hover:bg-white/10"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <p className="text-sm text-slate-700 dark:text-[#E2E8F0] leading-relaxed">
              This will permanently wipe your Firestore profile, 3D Digital ID, private CNIC verification, any Executive or Organizer role (resetting it to Position Open), all event registrations and VIP QR passes, local &amp; IndexedDB caches, and your login account.
            </p>

            {isPasswordAccount && (
              <div>
                <label
                  htmlFor="confirm-delete-password"
                  className="block text-xs font-semibold text-slate-700 dark:text-[#E2E8F0] mb-1.5"
                >
                  Enter your current password to verify identity
                </label>
                <input
                  id="confirm-delete-password"
                  type="password"
                  required
                  autoComplete="current-password"
                  value={deletePassword}
                  onChange={(e) => setDeletePassword(e.target.value)}
                  placeholder="Current account password"
                  className="w-full min-h-[44px] rounded-xl bg-slate-50 dark:bg-[#050B18] border border-slate-300 dark:border-white/20 px-3.5 text-sm text-[#050B18] dark:text-white focus:outline-none focus:ring-2 focus:ring-[#E11D48]"
                />
              </div>
            )}

            <div>
              <label
                htmlFor="confirm-delete-input"
                className="block text-xs font-semibold text-slate-700 dark:text-[#E2E8F0] mb-1.5"
              >
                Type <span className="font-mono font-bold text-[#E11D48] dark:text-[#FB7185]">DELETE</span> to confirm
              </label>
              <input
                id="confirm-delete-input"
                type="text"
                required
                value={deleteConfirmText}
                onChange={(e) => setDeleteConfirmText(e.target.value)}
                placeholder="DELETE"
                className="w-full min-h-[44px] rounded-xl bg-slate-50 dark:bg-[#050B18] border border-slate-300 dark:border-[#E11D48]/40 px-3.5 font-mono text-sm uppercase text-[#050B18] dark:text-white focus:outline-none focus:ring-2 focus:ring-[#E11D48]"
              />
            </div>

            <div className="flex items-center justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => {
                  setDeleteModalOpen(false);
                  setDeleteConfirmText('');
                  setDeletePassword('');
                }}
                className="min-h-[44px] px-4 rounded-xl text-sm font-medium text-slate-700 dark:text-[#E2E8F0] hover:bg-slate-100 dark:hover:bg-white/10"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={
                  deleting ||
                  deleteConfirmText.trim().toUpperCase() !== 'DELETE' ||
                  (isPasswordAccount && !deletePassword.trim())
                }
                className="min-h-[44px] inline-flex items-center gap-2 rounded-xl bg-[#E11D48] px-5 text-sm font-semibold text-white hover:bg-[#BE123C] disabled:opacity-50"
              >
                <Trash2 className="w-4 h-4" />
                {deleting ? 'Deleting Everything...' : 'Permanently Delete'}
              </button>
            </div>
          </form>
        </div>
      )}
    </section>
  );
};
