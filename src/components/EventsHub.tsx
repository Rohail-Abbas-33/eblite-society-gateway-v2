import React, { useMemo, useState } from 'react';
import { QRCodeSVG } from 'qrcode.react';
import {
  Award,
  Calendar,
  CheckCircle2,
  Clock,
  Edit3,
  ImagePlus,
  MapPin,
  Plus,
  QrCode,
  Radio,
  ScanLine,
  Search,
  Share2,
  Ticket,
  Trash2,
  UserCheck,
  Users,
  X,
} from 'lucide-react';
import { useGateway } from '../context/GatewayContext';
import { EBLITE_LOGO_URL } from '../data/societyData';
import { compressBannerImage } from '../lib/localStore';
import { buildEventWhatsAppMessage, triggerExternalWhatsAppLink } from '../lib/whatsappShare';
import type { EventCategory, EventRegistration, EventStatus, SocietyEvent } from '../types';
import { CertificateModal } from './CertificateModal';
import { QRScannerModal } from './QRScannerModal';

const CATEGORIES: Array<'All' | EventCategory> = [
  'All',
  'Academic',
  'Technical',
  'Sports',
  'Cultural',
  'Social',
  'Operations',
];

export const EventsHub: React.FC<{ onGoToId: () => void }> = ({ onGoToId }) => {
  const {
    user,
    profile,
    cachedProfile,
    isAdmin,
    isAdminOrMentor,
    userRole,
    events,
    eventBanners,
    eventCounts,
    myRegistrations,
    registerForEvent,
    saveEventAdmin,
    toggleEventStatusAdmin,
    deleteEventAdmin,
    openAuthModal,
    showToast,
  } = useGateway();

  const [categoryFilter, setCategoryFilter] = useState<'All' | EventCategory>('All');
  const [confirmDeleteEvent, setConfirmDeleteEvent] = useState<SocietyEvent | null>(null);
  const [statusFilter, setStatusFilter] = useState<'all' | EventStatus>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedEvent, setSelectedEvent] = useState<SocietyEvent | null>(null);
  const [activePass, setActivePass] = useState<EventRegistration | null>(null);
  const [certificateReg, setCertificateReg] = useState<EventRegistration | null>(null);
  const [scannerOpen, setScannerOpen] = useState(false);
  const [editorEvent, setEditorEvent] = useState<SocietyEvent | 'new' | null>(null);
  const [registeringId, setRegisteringId] = useState<string | null>(null);

  const checkedInRegistrations = useMemo(
    () => myRegistrations.filter((r) => Boolean(r.checkedIn)),
    [myRegistrations]
  );

  const filteredEvents = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return events.filter((e) => {
      if (categoryFilter !== 'All' && e.category !== categoryFilter) return false;
      if (statusFilter !== 'all' && e.status !== statusFilter) return false;
      if (q) {
        const hay = `${e.title} ${e.venue} ${e.chiefGuest} ${e.category}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [events, categoryFilter, statusFilter, searchQuery]);

  const getLiveCount = (evt: SocietyEvent) => eventCounts[evt.id] ?? 0;
  const getBannerSrc = (evt: SocietyEvent) => eventBanners[evt.id] || evt.bannerUrl || '';

  const liveActivePass = useMemo(
    () =>
      activePass
        ? (myRegistrations.find((r) => r.id === activePass.id) ?? activePass)
        : null,
    [activePass, myRegistrations]
  );

  const handleRegister = async (evt: SocietyEvent) => {
    if (!user) {
      openAuthModal('signin');
      return;
    }
    const activeProf = profile ?? cachedProfile;
    if (!activeProf?.rollNumber) {
      onGoToId();
      return;
    }
    setRegisteringId(evt.id);
    try {
      const reg = await registerForEvent(evt);
      if (reg) {
        setActivePass(reg);
      }
    } catch {
      // Toast already surfaced by GatewayContext
    } finally {
      setRegisteringId(null);
    }
  };

  return (
    <section className="mx-auto max-w-7xl px-4 sm:px-6 py-6 space-y-6">
      {/* Header Row */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
          <p className="text-xs font-semibold text-[#9A6B16] dark:text-[#E5C67E]">
            Official 2026–2027 Calendar · {events.length} Events
          </p>
          <h1 className="text-2xl sm:text-3xl font-display font-bold tracking-tight text-[#050B18] dark:text-white mt-1">
            Events Hub &amp; VIP QR Passes
          </h1>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          {checkedInRegistrations.length > 0 && (
            <button
              type="button"
              onClick={() => setCertificateReg(checkedInRegistrations[0])}
              className="min-h-[44px] inline-flex items-center gap-2 rounded-xl bg-[#E5C67E] px-4 py-2 text-sm font-bold text-[#050B18] hover:opacity-90 transition-opacity whitespace-nowrap shrink-0 shadow-sm"
            >
              <Award className="w-4 h-4" />
              My Certificates ({checkedInRegistrations.length})
            </button>
          )}
          {myRegistrations.length > 0 && (
            <button
              type="button"
              onClick={() => setActivePass(myRegistrations[0])}
              className="min-h-[44px] inline-flex items-center gap-2 rounded-xl border border-slate-300 dark:border-[#E5C67E]/40 bg-white dark:bg-[#0F1D3A]/80 px-4 py-2 text-sm font-semibold text-[#050B18] dark:text-white hover:bg-slate-50 dark:hover:bg-white/10 transition-colors whitespace-nowrap shrink-0"
            >
              <Ticket className="w-4 h-4 text-[#9A6B16] dark:text-[#E5C67E]" />
              My QR Passes ({myRegistrations.length})
            </button>
          )}
          {isAdmin && (
            <>
              <button
                type="button"
                onClick={() => setScannerOpen(true)}
                className="min-h-[44px] inline-flex items-center gap-2 rounded-xl bg-[#050B18] dark:bg-[#0F1D3A]/85 border border-[#E5C67E]/45 px-4 py-2 text-sm font-semibold text-white hover:bg-[#0F1D3A] dark:hover:bg-white/10 transition-colors whitespace-nowrap shrink-0"
              >
                <ScanLine className="w-4 h-4 text-[#E5C67E]" />
                QR Scanner
              </button>
              <button
                type="button"
                onClick={() => setEditorEvent('new')}
                className="min-h-[44px] inline-flex items-center gap-2 rounded-xl bg-[#050B18] dark:bg-[#E5C67E] px-4 py-2 text-sm font-bold text-white dark:text-[#050B18] hover:opacity-90 transition-opacity whitespace-nowrap shrink-0"
              >
                <Plus className="w-4 h-4" />
                Create Event
              </button>
            </>
          )}
        </div>
      </div>

      {/* Filter & Search Toolbar */}
      <div className="space-y-3">
        <div className="flex flex-col sm:flex-row gap-3">
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search events, venues, or chief guests..."
              className="w-full min-h-[44px] rounded-xl bg-white/90 dark:bg-[#0F1D3A]/70 border border-slate-300 dark:border-white/14 pl-10 pr-4 text-sm text-[#050B18] dark:text-white placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-[#E5C67E]/70"
            />
          </div>

          <div className="flex items-center gap-1 p-1 rounded-xl bg-slate-100 dark:bg-[#0F1D3A]/75 border border-slate-200 dark:border-white/12 self-start">
            {(['all', 'live', 'pending', 'completed'] as const).map((st) => (
              <button
                key={st}
                type="button"
                onClick={() => setStatusFilter(st)}
                className={`min-h-[38px] px-3 rounded-lg text-xs font-semibold capitalize transition-colors whitespace-nowrap shrink-0 ${
                  statusFilter === st
                    ? 'bg-[#050B18] dark:bg-[#E5C67E] text-white dark:text-[#050B18] shadow-sm'
                    : 'text-slate-700 dark:text-[#CBD5E1] hover:text-[#050B18] dark:hover:text-white'
                }`}
              >
                {st === 'all' ? 'All Status' : st === 'live' ? 'Live Now' : st}
              </button>
            ))}
          </div>
        </div>

        <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
          {CATEGORIES.map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => setCategoryFilter(cat)}
              className={`min-h-[36px] px-3.5 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
                categoryFilter === cat
                  ? 'bg-[#050B18] dark:bg-white text-white dark:text-[#050B18]'
                  : 'bg-white/85 dark:bg-[#0F1D3A]/60 border border-slate-200 dark:border-white/12 text-slate-700 dark:text-[#CBD5E1] hover:text-[#050B18] dark:hover:text-white'
              }`}
            >
              {cat}
            </button>
          ))}
        </div>
      </div>

      {/* Events Grid (Zero Financial Figures Exposed Publicly) */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
        {filteredEvents.map((evt) => {
          const isLive = evt.status === 'live';
          const reg = myRegistrations.find((r) => r.eventId === evt.id);
          const count = getLiveCount(evt);
          const bannerSrc = getBannerSrc(evt);

          return (
            <article
              key={evt.id}
              className="glass-panel rounded-2xl overflow-hidden flex flex-col justify-between transition-transform duration-200 hover:-translate-y-0.5 hover:border-[#E5C67E]/45"
            >
              <div>
                {/* Custom Uploaded Banner Header OR Sleek Frosted Status Strip */}
                {bannerSrc ? (
                  <div className="relative h-44 w-full overflow-hidden bg-[#050B18]">
                    <img
                      src={bannerSrc}
                      alt={`${evt.title} banner`}
                      referrerPolicy="no-referrer"
                      className="h-full w-full object-cover"
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-[#050B18]/92 via-[#050B18]/45 to-[#050B18]/25" />

                    <div className="absolute top-3 left-3 right-3 flex items-center justify-between gap-2">
                      {isLive ? (
                        <span className="inline-flex items-center gap-1.5 rounded-lg bg-[#E11D48] px-2.5 py-1 text-[13px] font-semibold text-white shadow-lg ring-1 ring-white/25">
                          <Radio className="w-3.5 h-3.5" />
                          Event Live Now
                        </span>
                      ) : (
                        <span className="inline-flex items-center rounded-lg bg-[#050B18]/80 backdrop-blur-md border border-white/20 px-2.5 py-1 text-[13px] font-semibold text-[#E5C67E]">
                          {evt.status === 'completed' ? 'Completed' : 'Status: Pending'}
                        </span>
                      )}

                      <span className="inline-flex items-center gap-1 rounded-lg bg-[#050B18]/80 backdrop-blur-md border border-white/20 px-2.5 py-1 text-[13px] font-mono font-semibold tabular-nums text-white">
                        <Users className="w-3.5 h-3.5 text-[#E5C67E]" />
                        {count}
                      </span>
                    </div>

                    <div className="absolute bottom-3 left-4 right-4">
                      <p className="text-[13px] font-medium text-[#E5C67E]">
                        {evt.category} · <span className="font-mono text-white">{evt.startTime}</span>
                      </p>
                      <h2 className="text-lg font-sans font-bold text-white leading-snug line-clamp-2 drop-shadow">
                        {evt.title}
                      </h2>
                    </div>
                  </div>
                ) : isLive ? (
                  <div className="bg-gradient-to-r from-[#E11D48] to-[#BE123C] text-white px-4 py-2.5 flex items-center justify-between text-xs font-semibold">
                    <span className="inline-flex items-center gap-1.5">
                      <Radio className="w-3.5 h-3.5" />
                      Event Live Now
                    </span>
                    <span className="font-mono tabular-nums inline-flex items-center gap-1">
                      <Users className="w-3.5 h-3.5" />
                      {count} Registered
                    </span>
                  </div>
                ) : (
                  <div className="bg-slate-100/90 dark:bg-[#050B18]/70 px-4 py-2.5 flex items-center justify-between text-xs font-semibold text-slate-700 dark:text-[#CBD5E1] border-b border-slate-200 dark:border-white/10">
                    <span className="inline-flex items-center gap-1.5">
                      <span
                        className={`w-2 h-2 rounded-full ${
                          evt.status === 'completed' ? 'bg-emerald-400' : 'bg-[#E5C67E]'
                        }`}
                      />
                      {evt.status === 'completed' ? 'Completed Event' : 'Status: Pending'}
                    </span>
                    <span className="font-mono tabular-nums inline-flex items-center gap-1 text-[#050B18] dark:text-[#E5C67E]">
                      <Users className="w-3.5 h-3.5" />
                      {count} Registered
                    </span>
                  </div>
                )}

                <div className="p-5 space-y-3.5">
                  {!bannerSrc && (
                    <div>
                      <p className="text-xs font-medium text-slate-600 dark:text-[#CBD5E1]">
                        {evt.category} · <span className="font-mono">{evt.startTime}</span>
                      </p>
                      <h2 className="text-lg font-display font-bold text-[#050B18] dark:text-white mt-1 leading-snug">
                        {evt.title}
                      </h2>
                    </div>
                  )}

                  <p className="text-sm text-slate-700 dark:text-[#CBD5E1] line-clamp-2 leading-relaxed">
                    {evt.description}
                  </p>

                  <div className="space-y-1.5 text-xs text-slate-700 dark:text-[#CBD5E1] pt-1">
                    <div className="flex items-start gap-2">
                      <UserCheck className="w-3.5 h-3.5 text-[#9A6B16] dark:text-[#E5C67E] shrink-0 mt-0.5" />
                      <span className="truncate">
                        <strong className="font-semibold text-[#050B18] dark:text-white">
                          Chief Guest:
                        </strong>{' '}
                        {evt.chiefGuest}
                      </span>
                    </div>
                    <div className="flex items-start gap-2">
                      <MapPin className="w-3.5 h-3.5 text-slate-500 dark:text-[#CBD5E1] shrink-0 mt-0.5" />
                      <span className="truncate">{evt.venue}</span>
                    </div>
                  </div>
                </div>
              </div>

              {/* Card Action Footer */}
              <div className="px-5 pb-5 pt-2 space-y-2">
                <div className="flex flex-wrap items-center gap-2">
                  {reg ? (
                    <button
                      type="button"
                      onClick={() => setActivePass(reg)}
                      className="flex-1 min-h-[44px] inline-flex items-center justify-center gap-1.5 rounded-xl bg-emerald-600 text-white px-3.5 text-xs font-semibold hover:bg-emerald-700 transition-colors whitespace-nowrap"
                    >
                      <QrCode className="w-4 h-4" />
                      View VIP QR Pass
                    </button>
                  ) : (
                    <button
                      type="button"
                      disabled={registeringId === evt.id || evt.status === 'completed'}
                      onClick={() => void handleRegister(evt)}
                      className="flex-1 min-h-[44px] inline-flex items-center justify-center gap-1.5 rounded-xl bg-[#050B18] dark:bg-white text-white dark:text-[#050B18] px-3.5 text-xs font-bold hover:opacity-90 disabled:opacity-50 transition-opacity whitespace-nowrap"
                    >
                      <Ticket className="w-4 h-4" />
                      {registeringId === evt.id
                        ? 'Issuing Pass...'
                        : evt.status === 'completed'
                          ? 'Registration Closed'
                          : 'Register & Get QR Pass'}
                    </button>
                  )}

                  <button
                    type="button"
                    onClick={() => setSelectedEvent(evt)}
                    className="min-h-[44px] px-3.5 rounded-xl border border-slate-300 dark:border-white/15 text-xs font-semibold text-[#050B18] dark:text-white hover:bg-slate-100 dark:hover:bg-white/10 transition-colors whitespace-nowrap shrink-0"
                  >
                    Details
                  </button>

                  {isAdmin && (
                    <button
                      type="button"
                      aria-label={`Edit ${evt.title}`}
                      onClick={() => setEditorEvent(evt)}
                      className="min-h-[44px] min-w-[44px] inline-flex items-center justify-center rounded-xl border border-[#E5C67E]/45 text-[#9A6B16] dark:text-[#E5C67E] hover:bg-[#E5C67E]/15 transition-colors"
                    >
                      <Edit3 className="w-4 h-4" />
                    </button>
                  )}

                  {isAdminOrMentor && (
                    <button
                      type="button"
                      aria-label={`Delete ${evt.title}`}
                      title="Delete Event"
                      onClick={() => setConfirmDeleteEvent(evt)}
                      className="min-h-[44px] min-w-[44px] inline-flex items-center justify-center rounded-xl border border-rose-500/40 text-rose-700 dark:text-rose-300 hover:bg-rose-500/10 transition-colors"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  )}
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  {reg?.checkedIn && (
                    <button
                      type="button"
                      onClick={() => setCertificateReg(reg)}
                      className="flex-1 min-h-[40px] inline-flex items-center justify-center gap-1.5 rounded-xl bg-[#E5C67E] px-3 text-xs font-bold text-[#050B18] hover:opacity-90 transition-opacity whitespace-nowrap"
                    >
                      <Award className="w-4 h-4" />
                      Download E-Certificate
                    </button>
                  )}

                  <button
                    type="button"
                    onClick={() => triggerExternalWhatsAppLink(buildEventWhatsAppMessage(evt))}
                    className={`${
                      reg?.checkedIn ? '' : 'w-full'
                    } min-h-[40px] inline-flex items-center justify-center gap-1.5 rounded-xl bg-[#15803D] hover:bg-[#166534] px-3.5 text-xs font-semibold text-white transition-colors whitespace-nowrap`}
                  >
                    <Share2 className="w-3.5 h-3.5" />
                    Share on WhatsApp
                  </button>
                </div>
              </div>
            </article>
          );
        })}
      </div>

      {/* In-App Delete Event Confirmation Modal (Admins & Mentor) */}
      {confirmDeleteEvent && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 backdrop-blur-sm p-4">
          <div className="w-full max-w-md rounded-3xl bg-white dark:bg-[#0A1326] border border-slate-200 dark:border-rose-500/40 p-6 space-y-4 shadow-2xl">
            <h3 className="text-lg font-display font-bold text-[#050B18] dark:text-white">
              Delete Event?
            </h3>
            <p className="text-sm text-slate-600 dark:text-[#CBD5E1]">
              Permanently remove{' '}
              <strong className="text-[#050B18] dark:text-white">
                &ldquo;{confirmDeleteEvent.title}&rdquo;
              </strong>{' '}
              and its banner from the cloud schedule? This action is recorded in the audit trail.
            </p>
            <div className="flex items-center justify-end gap-2 pt-1">
              <button
                type="button"
                onClick={() => setConfirmDeleteEvent(null)}
                className="min-h-[42px] px-4 rounded-xl border border-slate-300 dark:border-white/15 text-xs font-semibold text-[#050B18] dark:text-white"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={async () => {
                  const targetId = confirmDeleteEvent.id;
                  setConfirmDeleteEvent(null);
                  await deleteEventAdmin(targetId);
                }}
                className="min-h-[42px] inline-flex items-center gap-1.5 px-4 rounded-xl bg-rose-600 text-white text-xs font-bold hover:bg-rose-700"
              >
                <Trash2 className="w-3.5 h-3.5" />
                Delete Event
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Event Details Modal (Public Metadata Only — Zero Financial Figures) */}
      {selectedEvent && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 backdrop-blur-sm p-4 overflow-y-auto">
          <div className="w-full max-w-2xl rounded-3xl overflow-hidden bg-white dark:bg-[#0A1326] border border-slate-200 dark:border-[#E5C67E]/35 shadow-2xl my-auto">
            {getBannerSrc(selectedEvent) && (
              <div className="relative h-48 w-full bg-[#050B18]">
                <img
                  src={getBannerSrc(selectedEvent)}
                  alt={`${selectedEvent.title} banner`}
                  referrerPolicy="no-referrer"
                  className="h-full w-full object-cover"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-[#0A1326] via-[#050B18]/45 to-transparent" />
              </div>
            )}

            <div className="p-6 space-y-5">
              <div className="flex items-start justify-between gap-4">
                <div>
                  <p className="text-xs font-semibold text-[#9A6B16] dark:text-[#E5C67E]">
                    {selectedEvent.category} ·{' '}
                    {selectedEvent.status === 'live'
                      ? 'Event Live Now'
                      : selectedEvent.status === 'completed'
                        ? 'Completed'
                        : 'Pending'}{' '}
                    · <span className="font-mono">{getLiveCount(selectedEvent)} Registered</span>
                  </p>
                  <h3 className="font-display text-xl font-bold text-[#050B18] dark:text-white mt-1">
                    {selectedEvent.title}
                  </h3>
                </div>
                <button
                  type="button"
                  onClick={() => setSelectedEvent(null)}
                  className="min-h-[40px] min-w-[40px] inline-flex items-center justify-center rounded-xl text-slate-600 dark:text-[#CBD5E1] hover:bg-slate-100 dark:hover:bg-white/10"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              <p className="text-sm text-slate-700 dark:text-[#CBD5E1] leading-relaxed">
                {selectedEvent.description}
              </p>

              {/* Full Event Metadata */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-sm">
                <div className="rounded-xl bg-slate-50 dark:bg-[#050B18]/80 border border-slate-200 dark:border-white/10 p-3.5 space-y-1">
                  <p className="text-xs text-slate-600 dark:text-[#CBD5E1] flex items-center gap-1.5">
                    <UserCheck className="w-3.5 h-3.5 text-[#9A6B16] dark:text-[#E5C67E]" /> Chief Guest
                  </p>
                  <p className="font-semibold text-[#050B18] dark:text-white">
                    {selectedEvent.chiefGuest}
                  </p>
                </div>
                <div className="rounded-xl bg-slate-50 dark:bg-[#050B18]/80 border border-slate-200 dark:border-white/10 p-3.5 space-y-1">
                  <p className="text-xs text-slate-600 dark:text-[#CBD5E1] flex items-center gap-1.5">
                    <MapPin className="w-3.5 h-3.5 text-[#9A6B16] dark:text-[#E5C67E]" /> Exact Venue
                  </p>
                  <p className="font-semibold text-[#050B18] dark:text-white">
                    {selectedEvent.venue}
                  </p>
                </div>
                <div className="rounded-xl bg-slate-50 dark:bg-[#050B18]/80 border border-slate-200 dark:border-white/10 p-3.5 space-y-1">
                  <p className="text-xs text-slate-600 dark:text-[#CBD5E1] flex items-center gap-1.5">
                    <Calendar className="w-3.5 h-3.5 text-[#9A6B16] dark:text-[#E5C67E]" /> Start Timestamp
                  </p>
                  <p className="font-mono font-semibold tabular-nums text-[#050B18] dark:text-white">
                    {selectedEvent.startTime}
                  </p>
                </div>
                <div className="rounded-xl bg-slate-50 dark:bg-[#050B18]/80 border border-slate-200 dark:border-white/10 p-3.5 space-y-1">
                  <p className="text-xs text-slate-600 dark:text-[#CBD5E1] flex items-center gap-1.5">
                    <Clock className="w-3.5 h-3.5 text-[#9A6B16] dark:text-[#E5C67E]" /> End Timestamp
                  </p>
                  <p className="font-mono font-semibold tabular-nums text-[#050B18] dark:text-white">
                    {selectedEvent.endTime}
                  </p>
                </div>
              </div>

              {/* Public Share & Certificate Actions inside Event Details */}
              <div className="flex flex-wrap items-center justify-between gap-2.5 pt-2 border-t border-slate-200 dark:border-white/10">
                <button
                  type="button"
                  onClick={() =>
                    triggerExternalWhatsAppLink(buildEventWhatsAppMessage(selectedEvent))
                  }
                  className="min-h-[42px] inline-flex items-center gap-2 rounded-xl bg-[#15803D] hover:bg-[#166534] px-4 text-xs font-semibold text-white transition-colors whitespace-nowrap"
                >
                  <Share2 className="w-4 h-4" />
                  Share on WhatsApp
                </button>

                {(() => {
                  const detailReg = myRegistrations.find((r) => r.eventId === selectedEvent.id);
                  if (!detailReg?.checkedIn) return null;
                  return (
                    <button
                      type="button"
                      onClick={() => {
                        setSelectedEvent(null);
                        setCertificateReg(detailReg);
                      }}
                      className="min-h-[42px] inline-flex items-center gap-2 rounded-xl bg-[#E5C67E] px-4 text-xs font-bold text-[#050B18] hover:opacity-90 transition-opacity whitespace-nowrap"
                    >
                      <Award className="w-4 h-4" />
                      Download E-Certificate
                    </button>
                  );
                })()}
              </div>

              {/* Admin Quick Status & Metadata Controls */}
              {isAdmin && (
                <div className="flex flex-wrap items-center justify-between gap-3 pt-3 border-t border-slate-200 dark:border-white/10">
                  <span className="text-xs font-semibold text-[#9A6B16] dark:text-[#E5C67E]">
                    Executive Control ({userRole}):
                  </span>
                  <div className="flex flex-wrap items-center gap-2">
                    {(['live', 'pending', 'completed'] as const).map((st) => (
                      <button
                        key={st}
                        type="button"
                        onClick={async () => {
                          await toggleEventStatusAdmin(selectedEvent, st);
                          setSelectedEvent({ ...selectedEvent, status: st });
                        }}
                        className={`min-h-[36px] px-3 rounded-lg text-xs font-semibold capitalize ${
                          selectedEvent.status === st
                            ? st === 'live'
                              ? 'bg-[#E11D48] text-white'
                              : 'bg-[#050B18] dark:bg-[#E5C67E] text-white dark:text-[#050B18]'
                            : 'bg-slate-100 dark:bg-white/5 border border-slate-200 dark:border-white/12 text-slate-700 dark:text-[#CBD5E1]'
                        }`}
                      >
                        Set {st}
                      </button>
                    ))}
                    <button
                      type="button"
                      onClick={() => {
                        const target = selectedEvent;
                        setSelectedEvent(null);
                        setEditorEvent(target);
                      }}
                      className="min-h-[36px] px-3 rounded-lg text-xs font-semibold bg-[#050B18] dark:bg-[#E5C67E]/15 border border-[#E5C67E]/45 text-white dark:text-[#E5C67E]"
                    >
                      Edit Banner &amp; Metadata
                    </button>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* VIP QR Pass Modal */}
      {liveActivePass && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm p-4 overflow-y-auto">
          <div className="w-full max-w-sm rounded-3xl overflow-hidden bg-gradient-to-b from-[#0F1D3A] via-[#0A1326] to-[#050B18] text-white border border-[#E5C67E]/45 shadow-2xl my-auto">
            <div className="p-5 flex items-center justify-between border-b border-[#E5C67E]/25">
              <div className="flex items-center gap-2.5">
                <img
                  src={EBLITE_LOGO_URL}
                  alt="EBLITE Logo"
                  referrerPolicy="no-referrer"
                  className="w-9 h-9 rounded-xl object-cover ring-1 ring-[#E5C67E]/55"
                />
                <div>
                  <p className="text-[13px] font-semibold text-[#E5C67E]">Official VIP Event Pass</p>
                  <p className="font-sans text-sm font-bold text-white">EBLITE Society · UAJK</p>
                </div>
              </div>
              <button
                type="button"
                aria-label="Close pass"
                onClick={() => setActivePass(null)}
                className="min-h-[40px] min-w-[40px] inline-flex items-center justify-center rounded-xl text-[#E2E8F0] hover:bg-white/10"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-6 text-center space-y-5">
              <div>
                <p className="text-xs text-[#E5C67E] font-semibold">Confirmed Registration</p>
                <h3 className="text-lg font-bold text-white mt-1">
                  {liveActivePass.eventTitle}
                </h3>
              </div>

              <div className="inline-block rounded-2xl bg-white p-4 shadow-xl ring-2 ring-[#E5C67E]/45">
                <QRCodeSVG
                  value={JSON.stringify({
                    passCode: liveActivePass.passCode,
                    eventId: liveActivePass.eventId,
                    roll: liveActivePass.rollNumber,
                  })}
                  size={180}
                  level="H"
                  fgColor="#050B18"
                  bgColor="#FFFFFF"
                />
              </div>

              <div className="space-y-1">
                <p className="font-mono text-sm font-bold tracking-wider text-[#E5C67E]">
                  {liveActivePass.passCode}
                </p>
                <p className="text-base font-bold text-white">{liveActivePass.studentName}</p>
                <p className="text-xs text-[#CBD5E1] font-mono tabular-nums">
                  {liveActivePass.rollNumber} · {liveActivePass.department} · Session {liveActivePass.sessionSpan}
                </p>
              </div>

              <div
                className={`rounded-xl py-2.5 px-3 text-xs font-semibold inline-flex items-center justify-center gap-1.5 w-full border ${
                  liveActivePass.checkedIn
                    ? 'bg-emerald-500/20 border-emerald-400/40 text-emerald-300'
                    : 'bg-white/5 border-white/15 text-[#CBD5E1]'
                }`}
              >
                <CheckCircle2 className="w-4 h-4 shrink-0" />
                {liveActivePass.checkedIn
                  ? `Checked In (${liveActivePass.checkedInAt})`
                  : 'Present QR to President / VP / Supervisor at Venue Entry'}
              </div>

              {liveActivePass.checkedIn && (
                <button
                  type="button"
                  onClick={() => {
                    const checkedReg = liveActivePass;
                    setActivePass(null);
                    setCertificateReg(checkedReg);
                  }}
                  className="w-full min-h-[46px] inline-flex items-center justify-center gap-2 rounded-xl bg-[#E5C67E] px-4 text-sm font-bold text-[#050B18] hover:opacity-90 transition-opacity shadow-lg"
                >
                  <Award className="w-4 h-4" />
                  Download E-Certificate
                </button>
              )}

              {myRegistrations.length > 1 && (
                <div className="pt-2 border-t border-white/10 text-left space-y-1.5">
                  <p className="text-[13px] font-medium text-[#E2E8F0]">Switch Pass ({myRegistrations.length})</p>
                  <div className="flex flex-wrap gap-1.5">
                    {myRegistrations.map((r) => (
                      <button
                        key={r.id}
                        type="button"
                        onClick={() => setActivePass(r)}
                        className={`px-3 py-1.5 rounded-lg text-[13px] font-semibold truncate max-w-[180px] ${
                          r.id === liveActivePass.id
                            ? 'bg-[#E5C67E] text-[#050B18]'
                            : 'bg-white/10 text-[#E2E8F0] hover:bg-white/20'
                        }`}
                      >
                        {r.eventTitle}
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Admin Event Create / Edit Modal (With Custom Banner Uploader, Zero Budget Fields) */}
      {isAdmin && editorEvent && (
        <EventEditorModal
          initial={editorEvent === 'new' ? null : editorEvent}
          existingUploadedBanner={
            editorEvent !== 'new' ? eventBanners[editorEvent.id] || '' : ''
          }
          onClose={() => setEditorEvent(null)}
          onError={(msg) => showToast(msg, 'error')}
          onSave={async (data) => {
            await saveEventAdmin(data);
            setEditorEvent(null);
          }}
          onDelete={
            editorEvent !== 'new' && !editorEvent.isOfficialPdf
              ? async () => {
                  await deleteEventAdmin(editorEvent.id);
                  setEditorEvent(null);
                }
              : undefined
          }
        />
      )}

      {/* Admin Exclusive QR Scanner */}
      <QRScannerModal open={scannerOpen} onClose={() => setScannerOpen(false)} />

      {/* Auto-Generated Royal E-Certificate Modal (Unlocked when checkedIn === true) */}
      <CertificateModal
        registration={certificateReg}
        event={
          certificateReg
            ? events.find((e) => e.id === certificateReg.eventId) ?? null
            : null
        }
        onClose={() => setCertificateReg(null)}
      />
    </section>
  );
};

interface EditorProps {
  initial: SocietyEvent | null;
  existingUploadedBanner: string;
  onClose: () => void;
  onError: (msg: string) => void;
  onSave: (data: {
    id?: string;
    title: string;
    category: EventCategory;
    description: string;
    status: EventStatus;
    chiefGuest: string;
    venue: string;
    startTime: string;
    endTime: string;
    bannerUrl?: string;
    bannerBlobId?: string;
    uploadedBannerDataUrl?: string | null;
    clearUploadedBanner?: boolean;
  }) => Promise<void>;
  onDelete?: () => Promise<void>;
}

const EventEditorModal: React.FC<EditorProps> = ({
  initial,
  existingUploadedBanner,
  onClose,
  onError,
  onSave,
  onDelete,
}) => {
  const [title, setTitle] = useState(initial?.title ?? '');
  const [category, setCategory] = useState<EventCategory>(initial?.category ?? 'Academic');
  const [description, setDescription] = useState(initial?.description ?? '');
  const [status, setStatus] = useState<EventStatus>(initial?.status ?? 'pending');
  const [chiefGuest, setChiefGuest] = useState(initial?.chiefGuest ?? '');
  const [venue, setVenue] = useState(initial?.venue ?? '');
  const [startTime, setStartTime] = useState(initial?.startTime ?? '2027-01-15 10:00');
  const [endTime, setEndTime] = useState(initial?.endTime ?? '2027-01-15 14:00');
  const [bannerUrl, setBannerUrl] = useState(initial?.bannerUrl ?? '');
  const [uploadedPreview, setUploadedPreview] = useState<string | null>(
    existingUploadedBanner || null
  );
  const [newUploadedDataUrl, setNewUploadedDataUrl] = useState<string | null>(null);
  const [clearUploadedBanner, setClearUploadedBanner] = useState(false);
  const [compressing, setCompressing] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const handleBannerFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setCompressing(true);
    try {
      const dataUrl = await compressBannerImage(file);
      setUploadedPreview(dataUrl);
      setNewUploadedDataUrl(dataUrl);
      setBannerUrl('');
      setClearUploadedBanner(false);
    } catch (err) {
      onError(err instanceof Error ? err.message : 'Could not process banner image.');
    } finally {
      setCompressing(false);
      e.target.value = '';
    }
  };

  const handleClearBanner = () => {
    setUploadedPreview(null);
    setNewUploadedDataUrl(null);
    setBannerUrl('');
    setClearUploadedBanner(true);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      await onSave({
        id: initial?.id,
        title,
        category,
        description,
        status,
        chiefGuest,
        venue,
        startTime,
        endTime,
        bannerUrl,
        bannerBlobId: initial?.bannerBlobId ?? '',
        uploadedBannerDataUrl: newUploadedDataUrl,
        clearUploadedBanner,
      });
    } catch {
      // Toast already surfaced by GatewayContext
    } finally {
      setSubmitting(false);
    }
  };

  const effectivePreview = uploadedPreview || bannerUrl.trim();

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm p-4 overflow-y-auto">
      <form
        onSubmit={handleSubmit}
        className="w-full max-w-xl rounded-3xl bg-white dark:bg-[#0A1326] border border-slate-200 dark:border-[#E5C67E]/35 p-6 shadow-2xl space-y-4 my-auto"
      >
        <div className="flex items-center justify-between">
          <h3 className="text-lg font-bold text-[#050B18] dark:text-white">
            {initial ? 'Edit Event Metadata & Banner' : 'Schedule New Society Event'}
          </h3>
          <button
            type="button"
            onClick={onClose}
            className="min-h-[40px] min-w-[40px] inline-flex items-center justify-center rounded-xl text-slate-600 dark:text-[#E2E8F0] hover:bg-slate-100 dark:hover:bg-white/10"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Custom Event Banner Uploader (President, VP & Supervisor Only) */}
        <div className="rounded-2xl bg-slate-50 dark:bg-[#050B18]/80 border border-slate-200 dark:border-[#E5C67E]/30 p-4 space-y-3">
          <div className="flex items-center justify-between gap-2">
            <p className="text-xs font-semibold text-[#9A6B16] dark:text-[#E5C67E] inline-flex items-center gap-1.5">
              <ImagePlus className="w-4 h-4" />
              Custom Event Banner Image
            </p>
            {effectivePreview && (
              <button
                type="button"
                onClick={handleClearBanner}
                className="text-[13px] font-semibold text-[#E11D48] dark:text-[#FB7185] hover:underline"
              >
                Remove Banner
              </button>
            )}
          </div>

          {effectivePreview && (
            <div className="relative h-32 w-full rounded-xl overflow-hidden bg-[#050B18] border border-white/15">
              <img
                src={effectivePreview}
                alt="Event banner preview"
                className="h-full w-full object-cover"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-[#050B18]/85 via-[#050B18]/35 to-transparent" />
              <p className="absolute bottom-2 left-3 text-sm font-bold text-white truncate right-3">
                {title || 'Event Banner Preview'}
              </p>
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            <label className="min-h-[40px] inline-flex items-center justify-center gap-2 rounded-xl border border-dashed border-[#E5C67E]/50 bg-white dark:bg-[#0F1D3A]/60 px-3 text-xs font-semibold text-[#050B18] dark:text-white cursor-pointer hover:bg-slate-100 dark:hover:bg-white/10 transition-colors">
              <ImagePlus className="w-4 h-4 text-[#9A6B16] dark:text-[#E5C67E]" />
              {compressing ? 'Optimizing image...' : 'Upload Banner File'}
              <input
                type="file"
                accept="image/jpeg,image/png,image/webp"
                onChange={(e) => void handleBannerFile(e)}
                className="hidden"
              />
            </label>

            <input
              type="url"
              maxLength={2000}
              value={bannerUrl}
              onChange={(e) => {
                const nextUrl = e.target.value;
                setBannerUrl(nextUrl);
                if (nextUrl.trim()) {
                  setUploadedPreview(null);
                  setNewUploadedDataUrl(null);
                  setClearUploadedBanner(true);
                }
              }}
              placeholder="Or paste HTTPS banner URL..."
              className="w-full min-h-[40px] rounded-xl bg-white dark:bg-[#050B18] border border-slate-300 dark:border-white/15 px-3 text-xs text-[#050B18] dark:text-white placeholder:text-slate-400"
            />
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div className="sm:col-span-2">
            <label className="block text-xs font-semibold text-slate-700 dark:text-[#CBD5E1] mb-1">
              Event Title
            </label>
            <input
              type="text"
              required
              minLength={2}
              maxLength={140}
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              className="w-full min-h-[42px] rounded-xl bg-slate-50 dark:bg-[#050B18] border border-slate-300 dark:border-white/15 px-3 text-sm text-[#050B18] dark:text-white"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 dark:text-[#CBD5E1] mb-1">
              Category
            </label>
            <select
              value={category}
              onChange={(e) => setCategory(e.target.value as EventCategory)}
              className="w-full min-h-[42px] rounded-xl bg-slate-50 dark:bg-[#050B18] border border-slate-300 dark:border-white/15 px-3 text-sm text-[#050B18] dark:text-white"
            >
              {(['Academic', 'Technical', 'Sports', 'Cultural', 'Social', 'Operations'] as const).map(
                (c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                )
              )}
            </select>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 dark:text-[#CBD5E1] mb-1">
              Live Status
            </label>
            <select
              value={status}
              onChange={(e) => setStatus(e.target.value as EventStatus)}
              className="w-full min-h-[42px] rounded-xl bg-slate-50 dark:bg-[#050B18] border border-slate-300 dark:border-white/15 px-3 text-sm text-[#050B18] dark:text-white"
            >
              <option value="live">Live Now</option>
              <option value="pending">Pending</option>
              <option value="completed">Completed</option>
            </select>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 dark:text-[#CBD5E1] mb-1">
              Chief Guest
            </label>
            <input
              type="text"
              required
              maxLength={140}
              value={chiefGuest}
              onChange={(e) => setChiefGuest(e.target.value)}
              className="w-full min-h-[42px] rounded-xl bg-slate-50 dark:bg-[#050B18] border border-slate-300 dark:border-white/15 px-3 text-sm text-[#050B18] dark:text-white"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 dark:text-[#CBD5E1] mb-1">
              Venue / Location
            </label>
            <input
              type="text"
              required
              maxLength={160}
              value={venue}
              onChange={(e) => setVenue(e.target.value)}
              className="w-full min-h-[42px] rounded-xl bg-slate-50 dark:bg-[#050B18] border border-slate-300 dark:border-white/15 px-3 text-sm text-[#050B18] dark:text-white"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 dark:text-[#CBD5E1] mb-1">
              Start Timestamp
            </label>
            <input
              type="text"
              required
              maxLength={40}
              value={startTime}
              onChange={(e) => setStartTime(e.target.value)}
              className="w-full min-h-[42px] rounded-xl bg-slate-50 dark:bg-[#050B18] border border-slate-300 dark:border-white/15 px-3 font-mono text-sm text-[#050B18] dark:text-white"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 dark:text-[#CBD5E1] mb-1">
              End Timestamp
            </label>
            <input
              type="text"
              required
              maxLength={40}
              value={endTime}
              onChange={(e) => setEndTime(e.target.value)}
              className="w-full min-h-[42px] rounded-xl bg-slate-50 dark:bg-[#050B18] border border-slate-300 dark:border-white/15 px-3 font-mono text-sm text-[#050B18] dark:text-white"
            />
          </div>

          <div className="sm:col-span-2">
            <label className="block text-xs font-semibold text-slate-700 dark:text-[#CBD5E1] mb-1">
              Description
            </label>
            <textarea
              rows={3}
              required
              maxLength={1200}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              className="w-full rounded-xl bg-slate-50 dark:bg-[#050B18] border border-slate-300 dark:border-white/15 p-3 text-sm text-[#050B18] dark:text-white"
            />
          </div>
        </div>

        <p className="text-[13px] font-medium text-slate-700 dark:text-[#E2E8F0]">
          Financial ledgers are isolated from public events. Manage budgets exclusively in the Executive Budget &amp; Audit Hub.
        </p>

        <div className="flex items-center justify-between gap-3 pt-2">
          {onDelete ? (
            <button
              type="button"
              onClick={() => void onDelete()}
              className="min-h-[44px] inline-flex items-center gap-1.5 rounded-xl px-3.5 text-xs font-semibold text-[#E11D48] dark:text-[#FB7185] hover:bg-[#E11D48]/15"
            >
              <Trash2 className="w-4 h-4" />
              Delete
            </button>
          ) : (
            <span />
          )}
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onClose}
              className="min-h-[44px] px-4 rounded-xl text-sm font-medium text-slate-700 dark:text-[#CBD5E1] hover:bg-slate-100 dark:hover:bg-white/10"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting || compressing}
              className="min-h-[44px] px-5 rounded-xl bg-[#050B18] dark:bg-[#E5C67E] text-white dark:text-[#050B18] text-sm font-bold hover:opacity-90 disabled:opacity-50"
            >
              {submitting ? 'Saving...' : 'Save Event'}
            </button>
          </div>
        </div>
      </form>
    </div>
  );
};
