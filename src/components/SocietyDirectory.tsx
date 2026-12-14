import React, { useEffect, useMemo, useState } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  Edit3,
  FileDown,
  KeyRound,
  Mail,
  Phone,
  Save,
  Search,
  Shield,
  ShieldCheck,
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
import type { CnicVerification, DirectoryGroup, DirectorySlot, UserProfile } from '../types';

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
    subtitle: 'Stage Direction, Film, Audio, Lighting & Broadcast (6)',
  },
];

export const SocietyDirectory: React.FC<{ onGoToProfile?: () => void }> = ({ onGoToProfile }) => {
  const {
    profile,
    cachedProfile,
    isAdmin,
    isPresidentOrVP,
    isCnicVerifiedExec,
    userRole,
    helpline,
    directoryAppointments,
    registeredUsers,
    signDeclarationPledge,
    appointDirectorySlot,
    vacateDirectorySlot,
    fetchUserCnicAdmin,
    approveUserCnicAdmin,
    saveHelplineAdmin,
  } = useGateway();

  const activeProfile = profile ?? cachedProfile;
  const pledgeSigned = Boolean(activeProfile?.pledgeSigned);
  const [pledgeChecked, setPledgeChecked] = useState(pledgeSigned);
  const [signingPledge, setSigningPledge] = useState(false);

  // Intuitive 'Manage & Assign Organizers' Panel State (Verified President & VP ONLY)
  const [userSearch, setUserSearch] = useState('');
  const [rowSlotMap, setRowSlotMap] = useState<Record<string, string>>({});
  const [assigningUid, setAssigningUid] = useState<string | null>(null);
  const [inspectedCnic, setInspectedCnic] = useState<Record<string, CnicVerification | null>>({});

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
  const appointedCount = Object.keys(directoryAppointments).length;

  const handlePledge = async () => {
    setSigningPledge(true);
    try {
      await signDeclarationPledge();
    } finally {
      setSigningPledge(false);
    }
  };

  const handleOneClickAssign = async (targetUser: UserProfile) => {
    const slotId = rowSlotMap[targetUser.uid] || DIRECTORY_SLOTS[2].slotId; // defaults to Supervisor or selected slot
    const slot = DIRECTORY_SLOTS.find((s) => s.slotId === slotId);
    if (!slot) return;
    setAssigningUid(targetUser.uid);
    try {
      await appointDirectorySlot(slot, targetUser);
    } finally {
      setAssigningUid(null);
    }
  };

  const handleInspectCnic = async (u: UserProfile) => {
    const res = await fetchUserCnicAdmin(u.uid);
    setInspectedCnic((prev) => ({ ...prev, [u.uid]: res }));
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

      {/* 1. Manage & Assign Organizers Panel (STRICTLY Verified President & Vice President ONLY) */}
      {isPresidentOrVP && (
        <div className="glass-executive rounded-3xl p-6 space-y-5">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex items-start gap-3">
              <div className="w-10 h-10 rounded-xl bg-[#E5C67E]/15 text-[#9A6B16] dark:text-[#E5C67E] border border-[#E5C67E]/35 flex items-center justify-center shrink-0">
                <Shield className="w-5 h-5" />
              </div>
              <div>
                <h2 className="text-lg font-display font-bold text-[#050B18] dark:text-white">
                  Manage &amp; Assign Organizers ({userRole})
                </h2>
                <p className="text-xs text-slate-700 dark:text-[#CBD5E1] mt-0.5">
                  Select a Society Directory role for any registered student or faculty member and click Assign to update Supervisor, 4 Finance Team, 3 General Secretaries, 6 Junior Core, or 6 Production House roles instantly.
                </p>
              </div>
            </div>
            <span className="text-xs font-mono font-bold text-[#9A6B16] dark:text-[#E5C67E] whitespace-nowrap tabular-nums">
              {registeredUsers.length} Users · {appointedCount}/22 Assigned
            </span>
          </div>

          {!isCnicVerifiedExec ? (
            <div className="rounded-2xl bg-[#E5C67E]/12 border border-[#E5C67E]/40 p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div className="space-y-1">
                <p className="text-sm font-bold text-[#9A6B16] dark:text-[#E5C67E] inline-flex items-center gap-2">
                  <KeyRound className="w-4 h-4" />
                  Executive CNIC Verification Required
                </p>
                <p className="text-xs text-slate-700 dark:text-[#CBD5E1]">
                  Verify your private CNIC in 3D ID &amp; Profile Settings to unlock single-click Society Directory organizer assignments.
                </p>
              </div>
              {onGoToProfile && (
                <button
                  type="button"
                  onClick={onGoToProfile}
                  className="min-h-[44px] inline-flex items-center justify-center gap-2 rounded-xl bg-[#050B18] dark:bg-[#E5C67E] px-4 text-xs font-bold text-white dark:text-[#050B18] hover:opacity-90 whitespace-nowrap shrink-0"
                >
                  Verify CNIC Now
                </button>
              )}
            </div>
          ) : (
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
                    const cnicInfo = inspectedCnic[u.uid];
                    const currentAppts = Object.values(directoryAppointments).filter(
                      (a) => a.userId === u.uid
                    );
                    const chosenSlotId = rowSlotMap[u.uid] || DIRECTORY_SLOTS[2].slotId;

                    return (
                      <div
                        key={u.uid}
                        className="py-3.5 flex flex-col lg:flex-row lg:items-center justify-between gap-3 text-xs"
                      >
                        <div className="min-w-0 space-y-0.5">
                          <p className="font-semibold text-[#050B18] dark:text-white truncate">
                            {u.studentName || u.displayName}{' '}
                            {u.rollNumber && (
                              <span className="font-mono text-[#9A6B16] dark:text-[#E5C67E]">
                                · {u.rollNumber}
                              </span>
                            )}
                          </p>
                          <p className="text-slate-600 dark:text-[#CBD5E1] truncate">
                            {u.email} {u.department ? `· ${u.department}` : ''}{' '}
                            {u.cnicVerified && (
                              <span className="text-emerald-600 dark:text-emerald-400 font-semibold">
                                · CNIC Verified
                              </span>
                            )}
                          </p>
                          {currentAppts.length > 0 && (
                            <p className="text-emerald-600 dark:text-emerald-400 font-semibold">
                              Active Roles: {currentAppts.map((a) => a.roleTitle).join(', ')}
                            </p>
                          )}
                          {cnicInfo !== undefined && (
                            <p className="font-mono text-[11px] text-[#050B18] dark:text-[#E5C67E]">
                              {cnicInfo
                                ? `Private CNIC: ${cnicInfo.cnic} (${cnicInfo.requestedRole} — ${cnicInfo.status})`
                                : 'No CNIC submitted by this user.'}
                            </p>
                          )}
                        </div>

                        <div className="flex flex-wrap items-center gap-2 shrink-0">
                          <select
                            aria-label={`Select directory role for ${u.studentName || u.displayName}`}
                            value={chosenSlotId}
                            onChange={(e) =>
                              setRowSlotMap((prev) => ({ ...prev, [u.uid]: e.target.value }))
                            }
                            className="min-h-[38px] max-w-[230px] rounded-xl bg-slate-50 dark:bg-[#0F1D3A] border border-slate-300 dark:border-white/15 px-2.5 text-xs text-[#050B18] dark:text-white"
                          >
                            {GROUPS.map((g) => (
                              <optgroup key={g.key} label={g.title}>
                                {DIRECTORY_SLOTS.filter((s) => s.group === g.key).map((s) => {
                                  const holder = directoryAppointments[s.slotId];
                                  return (
                                    <option key={s.slotId} value={s.slotId}>
                                      {s.roleTitle}{' '}
                                      {holder ? `(${holder.studentName})` : '(Open)'}
                                    </option>
                                  );
                                })}
                              </optgroup>
                            ))}
                          </select>

                          <button
                            type="button"
                            disabled={assigningUid === u.uid}
                            onClick={() => void handleOneClickAssign(u)}
                            className="min-h-[38px] inline-flex items-center gap-1.5 px-3.5 rounded-xl bg-[#050B18] dark:bg-[#E5C67E] text-white dark:text-[#050B18] font-bold hover:opacity-90 disabled:opacity-50"
                          >
                            <UserPlus className="w-3.5 h-3.5" />
                            {assigningUid === u.uid ? 'Assigning...' : 'Assign Role'}
                          </button>

                          <button
                            type="button"
                            onClick={() => void handleInspectCnic(u)}
                            className="min-h-[38px] px-3 rounded-xl bg-slate-100 dark:bg-white/8 border border-slate-200 dark:border-white/12 text-[#050B18] dark:text-[#CBD5E1] font-medium hover:bg-slate-200 dark:hover:bg-white/15"
                          >
                            CNIC
                          </button>

                          {cnicInfo && cnicInfo.status === 'pending' && (
                            <button
                              type="button"
                              onClick={() => void approveUserCnicAdmin(u)}
                              className="min-h-[38px] px-3 rounded-xl bg-emerald-600 text-white font-semibold hover:bg-emerald-700"
                            >
                              Approve
                            </button>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          )}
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
            const appt = directoryAppointments[slot.slotId];
            return (
              <div
                key={slot.slotId}
                className="glass-executive rounded-2xl p-5 flex flex-col justify-between gap-4"
              >
                <div>
                  <p className="text-xs font-bold text-[#9A6B16] dark:text-[#E5C67E]">
                    {slot.roleTitle}
                  </p>
                  <h3 className="text-lg font-bold text-[#050B18] dark:text-white mt-0.5">
                    {appt ? appt.studentName : 'Position Open'}
                  </h3>
                  <p className="text-xs font-mono text-slate-600 dark:text-[#CBD5E1] mt-0.5">
                    {appt
                      ? `${appt.department || 'UAJK'} ${appt.rollNumber ? `· ${appt.rollNumber}` : ''}`
                      : slot.sessionTarget}
                  </p>
                  <p className="text-xs text-slate-700 dark:text-[#CBD5E1]/90 mt-2 leading-relaxed">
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
                <label className="block text-[11px] font-semibold text-slate-700 dark:text-[#CBD5E1] mb-1">
                  Campus Security Number
                </label>
                <input
                  type="text"
                  required
                  minLength={3}
                  maxLength={40}
                  value={campusSecurity}
                  onChange={(e) => setCampusSecurity(e.target.value)}
                  className="w-full min-h-[40px] rounded-xl bg-white dark:bg-[#050B18] border border-slate-300 dark:border-white/15 px-3 font-mono text-xs text-[#050B18] dark:text-white"
                />
              </div>
              <div>
                <label className="block text-[11px] font-semibold text-slate-700 dark:text-[#CBD5E1] mb-1">
                  Medical Center Number
                </label>
                <input
                  type="text"
                  required
                  minLength={3}
                  maxLength={40}
                  value={medicalCenter}
                  onChange={(e) => setMedicalCenter(e.target.value)}
                  className="w-full min-h-[40px] rounded-xl bg-white dark:bg-[#050B18] border border-slate-300 dark:border-white/15 px-3 font-mono text-xs text-[#050B18] dark:text-white"
                />
              </div>
              <div>
                <label className="block text-[11px] font-semibold text-slate-700 dark:text-[#CBD5E1] mb-1">
                  Department Desk Label
                </label>
                <input
                  type="text"
                  required
                  minLength={3}
                  maxLength={140}
                  value={departmentDesk}
                  onChange={(e) => setDepartmentDesk(e.target.value)}
                  className="w-full min-h-[40px] rounded-xl bg-white dark:bg-[#050B18] border border-slate-300 dark:border-white/15 px-3 text-xs text-[#050B18] dark:text-white"
                />
              </div>
              <div>
                <label className="block text-[11px] font-semibold text-slate-700 dark:text-[#CBD5E1] mb-1">
                  Additional Line Label (Optional)
                </label>
                <input
                  type="text"
                  maxLength={80}
                  value={additionalLabel}
                  onChange={(e) => setAdditionalLabel(e.target.value)}
                  placeholder="e.g., Proctor Office"
                  className="w-full min-h-[40px] rounded-xl bg-white dark:bg-[#050B18] border border-slate-300 dark:border-white/15 px-3 text-xs text-[#050B18] dark:text-white"
                />
              </div>
              <div>
                <label className="block text-[11px] font-semibold text-slate-700 dark:text-[#CBD5E1] mb-1">
                  Additional Line Number (Optional)
                </label>
                <input
                  type="text"
                  maxLength={40}
                  value={additionalNumber}
                  onChange={(e) => setAdditionalNumber(e.target.value)}
                  placeholder="+92-5822-XXXXXX"
                  className="w-full min-h-[40px] rounded-xl bg-white dark:bg-[#050B18] border border-slate-300 dark:border-white/15 px-3 font-mono text-xs text-[#050B18] dark:text-white"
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

      {/* 5. Complete Organizer Hierarchy (22 Official Slots — Real Appointed Users Only) */}
      <div className="space-y-6">
        <div className="flex items-center justify-between gap-3">
          <div>
            <h2 className="text-xl sm:text-2xl font-display font-bold text-[#050B18] dark:text-white">
              Official Organizer Hierarchy ({appointedCount} / {DIRECTORY_SLOTS.length} Appointed)
            </h2>
            <p className="text-sm text-slate-700 dark:text-[#CBD5E1] mt-0.5">
              All 22 leadership positions across Main Core-Body, Finance, Secretariat, Junior Core (2025 &amp; 2026), and Team Production House are populated strictly from appointed registered members.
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
                  <h3 className="font-display text-base sm:text-lg font-bold text-[#050B18] dark:text-white">
                    {group.title}
                  </h3>
                  <span className="text-xs text-slate-600 dark:text-[#CBD5E1]">
                    {group.subtitle}
                  </span>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                  {slots.map((slot: DirectorySlot) => {
                    const appt = directoryAppointments[slot.slotId];
                    return (
                      <div
                        key={slot.slotId}
                        className={`${
                          isExecGroup ? 'glass-executive' : 'glass-panel'
                        } rounded-2xl p-4 flex flex-col justify-between gap-3`}
                      >
                        <div className="space-y-1.5">
                          <div className="flex items-center justify-between gap-2 text-xs">
                            <span className="font-bold text-[#9A6B16] dark:text-[#E5C67E]">
                              {slot.roleTitle}
                            </span>
                            <span className="font-mono text-slate-600 dark:text-[#CBD5E1]">
                              {appt?.department || slot.sessionTarget}
                            </span>
                          </div>

                          {appt ? (
                            <div>
                              <p className="text-base font-bold text-[#050B18] dark:text-white inline-flex items-center gap-1.5">
                                <UserCheck className="w-4 h-4 text-emerald-500 shrink-0" />
                                {appt.studentName}
                              </p>
                              {(appt.rollNumber || appt.sessionSpan) && (
                                <p className="text-xs font-mono text-slate-600 dark:text-[#CBD5E1] mt-0.5 tabular-nums">
                                  {appt.rollNumber}
                                  {appt.sessionSpan ? ` · Session ${appt.sessionSpan}` : ''}
                                </p>
                              )}
                            </div>
                          ) : (
                            <p className="text-sm font-medium text-slate-500 dark:text-[#CBD5E1]/70 italic">
                              Position Open — Awaiting Executive Appointment
                            </p>
                          )}

                          <p className="text-xs text-slate-700 dark:text-[#CBD5E1] leading-relaxed">
                            {slot.focus}
                          </p>
                        </div>

                        {isCnicVerifiedExec && appt && (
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
