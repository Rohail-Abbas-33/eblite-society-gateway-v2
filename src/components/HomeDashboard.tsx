import React from 'react';
import {
  ArrowRight,
  BarChart3,
  BookOpen,
  Calendar,
  Camera,
  CreditCard,
  Landmark,
  Mail,
  Radio,
  ShieldCheck,
  Users,
} from 'lucide-react';
import { useGateway } from '../context/GatewayContext';
import { EBLITE_LOGO_URL } from '../data/societyData';
import type { ActiveTab } from '../types';

interface Props {
  onNavigate: (
    tab: ActiveTab,
    hubSection?: 'polls' | 'memories' | 'notes' | 'gpa' | 'feedback'
  ) => void;
}

export const HomeDashboard: React.FC<Props> = ({ onNavigate }) => {
  const {
    user,
    authLoading,
    profile,
    cachedProfile,
    userRole,
    isAdmin,
    events,
    eventBanners,
    eventCounts,
    myRegistrations,
    polls,
    studyMaterials,
    signInWithGoogle,
    openAuthModal,
  } = useGateway();

  const activeProfile = profile ?? cachedProfile;
  const liveEvents = events.filter((e) => e.status === 'live');
  const openPollsCount = polls.filter((p) => p.status === 'open').length;

  return (
    <div className="mx-auto max-w-7xl px-4 sm:px-6 py-6 space-y-8">
      {/* Airy Frosted Glass Royal Hero Banner */}
      <section className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-[#070E1F] via-[#0F1D3A]/95 to-[#050B18] text-white p-6 sm:p-10 shadow-2xl border border-[#E5C67E]/30">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -top-28 -right-24 w-80 h-80 rounded-full bg-[#E5C67E]/12 blur-3xl"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -bottom-28 left-1/4 w-72 h-72 rounded-full bg-slate-400/10 blur-3xl"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute bottom-0 right-1/4 w-56 h-56 rounded-full bg-[#E11D48]/10 blur-3xl"
        />

        <div className="relative z-10 grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
          <div className="lg:col-span-8 space-y-5">
            <p className="text-xs sm:text-sm font-semibold text-[#E5C67E] tracking-wide">
              University of Azad Jammu &amp; Kashmir · EE &amp; BMET Engineering Society
            </p>
            <h1 className="text-3xl sm:text-4xl lg:text-5xl font-display font-bold tracking-tight text-white leading-[1.12]">
              EBLITE Society Gateway
            </h1>
            <p className="text-sm sm:text-base text-[#CBD5E1] max-w-2xl leading-relaxed">
              Electrical &amp; Biomedical Leaders in Innovation, Technology &amp; Engineering. Generate your 3D Digital Student ID, claim scannable VIP QR Event Passes, participate in live society polls, share event memories, and download offline study notes.
            </p>

            <div className="flex flex-wrap items-center gap-3 pt-1">
              {!user ? (
                <>
                  <button
                    type="button"
                    disabled={authLoading}
                    onClick={() => void signInWithGoogle()}
                    className="min-h-[48px] inline-flex items-center justify-center gap-2.5 rounded-xl bg-white text-[#050B18] px-5 py-3 text-sm font-bold hover:bg-slate-100 transition-colors shadow-lg whitespace-nowrap"
                  >
                    <svg className="w-4 h-4" viewBox="0 0 24 24" aria-hidden="true">
                      <path
                        fill="#4285F4"
                        d="M23.49 12.27c0-.79-.07-1.54-.2-2.27H12v4.51h6.47a5.54 5.54 0 0 1-2.4 3.63v3.01h3.88c2.27-2.09 3.54-5.17 3.54-8.88z"
                      />
                      <path
                        fill="#34A853"
                        d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.88-3.01c-1.08.72-2.45 1.15-4.05 1.15-3.12 0-5.77-2.11-6.72-4.96H1.29v3.1A12 12 0 0 0 12 24z"
                      />
                      <path
                        fill="#FBBC05"
                        d="M5.28 14.27a7.18 7.18 0 0 1 0-4.54V6.63H1.29a12 12 0 0 0 0 10.74l3.99-3.1z"
                      />
                      <path
                        fill="#EA4335"
                        d="M12 4.77c1.76 0 3.35.61 4.6 1.8l3.45-3.45C17.95 1.19 15.24 0 12 0 7.31 0 3.25 2.69 1.29 6.63l3.99 3.1C6.23 6.88 8.88 4.77 12 4.77z"
                      />
                    </svg>
                    {authLoading ? 'Connecting...' : 'Continue with Google'}
                  </button>
                  <button
                    type="button"
                    disabled={authLoading}
                    onClick={() => openAuthModal('signin')}
                    className="min-h-[48px] inline-flex items-center justify-center gap-2 rounded-xl bg-[#2563EB] hover:bg-[#1D4ED8] text-white px-5 py-3 text-sm font-bold transition-colors shadow-lg whitespace-nowrap"
                  >
                    <Mail className="w-4 h-4" />
                    Email Sign In / Sign Up
                  </button>
                </>
              ) : (
                <button
                  type="button"
                  onClick={() => onNavigate('events')}
                  className="min-h-[48px] inline-flex items-center justify-center gap-2 rounded-xl bg-white text-[#050B18] px-5 py-3 text-sm font-bold hover:bg-slate-100 transition-colors shadow-lg whitespace-nowrap"
                >
                  Explore Live Events
                  <ArrowRight className="w-4 h-4" />
                </button>
              )}

              <button
                type="button"
                onClick={() => onNavigate('id')}
                className="min-h-[48px] inline-flex items-center justify-center gap-2 rounded-xl bg-white/8 backdrop-blur-md border border-[#E5C67E]/40 px-5 py-3 text-sm font-semibold text-white hover:bg-white/14 transition-colors whitespace-nowrap"
              >
                <CreditCard className="w-4 h-4 text-[#E5C67E]" />
                {activeProfile?.rollNumber ? 'Open My 3D Student ID' : 'Create 3D Student ID'}
              </button>

              {isAdmin && (
                <button
                  type="button"
                  onClick={() => onNavigate('budget')}
                  className="min-h-[48px] inline-flex items-center justify-center gap-2 rounded-xl bg-[#E5C67E]/15 border border-[#E5C67E]/45 px-4 py-3 text-sm font-semibold text-[#E5C67E] hover:bg-[#E5C67E]/25 transition-colors whitespace-nowrap"
                >
                  <Landmark className="w-4 h-4" />
                  Executive Budget Hub
                </button>
              )}
            </div>
          </div>

          <div className="lg:col-span-4 flex flex-col items-center justify-center gap-4">
            <img
              src={EBLITE_LOGO_URL}
              alt="EBLITE Society Official Logo"
              referrerPolicy="no-referrer"
              className="w-40 h-40 sm:w-48 sm:h-48 rounded-3xl object-cover shadow-2xl ring-2 ring-[#E5C67E]/55 bg-[#050B18]"
            />
            {activeProfile?.rollNumber && (
              <div className="text-center space-y-0.5">
                <p className="text-xs font-medium text-[#E5C67E]">
                  {user ? `Signed In · ${userRole}` : 'Cached Offline Profile'}
                </p>
                <p className="text-sm font-semibold text-white">
                  {activeProfile.studentName} ·{' '}
                  <span className="font-mono text-[#CBD5E1]">{activeProfile.rollNumber}</span>
                </p>
                <p className="text-xs font-mono font-semibold text-[#CBD5E1] tabular-nums">
                  Session: {activeProfile.sessionSpan}
                </p>
              </div>
            )}
          </div>
        </div>
      </section>

      {/* 4-Column KPI Strip */}
      <section className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <button
          type="button"
          onClick={() => onNavigate('events')}
          className="glass-panel rounded-2xl p-5 text-left hover:border-[#E11D48]/50 transition-colors"
        >
          <p className="text-xs font-medium text-slate-600 dark:text-[#CBD5E1]">Events Live Now</p>
          <p className="text-2xl font-bold font-mono tabular-nums text-[#E11D48] dark:text-[#FB7185] mt-1">
            {liveEvents.length}
          </p>
          <p className="text-xs text-slate-600 dark:text-[#CBD5E1]/80 mt-1">
            of {events.length} scheduled events
          </p>
        </button>

        <button
          type="button"
          onClick={() => onNavigate('events')}
          className="glass-panel rounded-2xl p-5 text-left hover:border-emerald-500/50 transition-colors"
        >
          <p className="text-xs font-medium text-slate-600 dark:text-[#CBD5E1]">My VIP QR Passes</p>
          <p className="text-2xl font-bold font-mono tabular-nums text-emerald-600 dark:text-emerald-400 mt-1">
            {myRegistrations.length}
          </p>
          <p className="text-xs text-slate-600 dark:text-[#CBD5E1]/80 mt-1">
            Synced for offline entry
          </p>
        </button>

        <button
          type="button"
          onClick={() => onNavigate('hub', 'polls')}
          className="glass-executive rounded-2xl p-5 text-left hover:border-[#E5C67E]/65 transition-colors"
        >
          <p className="text-xs font-medium text-slate-600 dark:text-[#CBD5E1]">Active Consensus Polls</p>
          <p className="text-2xl font-bold font-mono tabular-nums text-[#9A6B16] dark:text-[#E5C67E] mt-1">
            {openPollsCount}
          </p>
          <p className="text-xs text-slate-600 dark:text-[#CBD5E1]/80 mt-1">
            Open for member voting
          </p>
        </button>

        <button
          type="button"
          onClick={() => onNavigate('hub', 'notes')}
          className="glass-panel rounded-2xl p-5 text-left hover:border-white/30 transition-colors"
        >
          <p className="text-xs font-medium text-slate-600 dark:text-[#CBD5E1]">Study Resources</p>
          <p className="text-2xl font-bold font-mono tabular-nums text-[#050B18] dark:text-white mt-1">
            {studyMaterials.length}
          </p>
          <p className="text-xs text-slate-600 dark:text-[#CBD5E1]/80 mt-1">
            EE &amp; BMET downloadable notes
          </p>
        </button>
      </section>

      {/* Live Now / Scheduled Events Spotlight */}
      <section className="space-y-4">
        <div className="flex items-center justify-between gap-3">
          <div>
            <h2 className="text-xl sm:text-2xl font-display font-bold tracking-tight text-[#050B18] dark:text-white">
              {liveEvents.length > 0 ? 'Happening Live at UAJK' : 'Upcoming Society Calendar'}
            </h2>
            <p className="text-sm text-slate-700 dark:text-[#CBD5E1] mt-0.5">
              {liveEvents.length > 0
                ? 'Claim your scannable VIP QR Pass with real-time seat tracking.'
                : 'Official EBLITE Society events awaiting Executive activation. Register to claim your VIP QR Pass.'}
            </p>
          </div>
          <button
            type="button"
            onClick={() => onNavigate('events')}
            className="text-sm font-semibold text-[#9A6B16] dark:text-[#E5C67E] hover:underline whitespace-nowrap shrink-0"
          >
            View All {events.length} Events
          </button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
          {(liveEvents.length > 0 ? liveEvents : events).slice(0, 3).map((evt) => {
            const count = eventCounts[evt.id] ?? 0;
            const isLive = evt.status === 'live';
            const bannerSrc = eventBanners[evt.id] || evt.bannerUrl || '';
            return (
              <div
                key={evt.id}
                className="glass-panel rounded-2xl overflow-hidden flex flex-col justify-between"
              >
                <div>
                  {bannerSrc ? (
                    <div className="relative h-36 w-full bg-[#050B18]">
                      <img
                        src={bannerSrc}
                        alt={`${evt.title} banner`}
                        referrerPolicy="no-referrer"
                        className="h-full w-full object-cover"
                      />
                      <div className="absolute inset-0 bg-gradient-to-t from-[#050B18]/90 via-[#050B18]/40 to-transparent" />
                      <div className="absolute top-2.5 left-3 right-3 flex items-center justify-between text-[13px] font-semibold">
                        <span
                          className={`px-2 py-0.5 rounded-md ${
                            isLive
                              ? 'bg-[#E11D48] text-white'
                              : 'bg-[#050B18]/75 text-[#E5C67E] border border-white/15'
                          }`}
                        >
                          {isLive ? 'Event Live Now' : 'Pending'}
                        </span>
                        <span className="font-mono text-white bg-[#050B18]/70 px-2 py-0.5 rounded-md border border-white/15">
                          {count} Registered
                        </span>
                      </div>
                    </div>
                  ) : isLive ? (
                    <div className="bg-gradient-to-r from-[#E11D48] to-[#BE123C] text-white px-4 py-2 flex items-center justify-between text-xs font-semibold">
                      <span className="inline-flex items-center gap-1.5">
                        <Radio className="w-3.5 h-3.5" />
                        Event Live Now
                      </span>
                      <span className="font-mono tabular-nums">{count} Registered</span>
                    </div>
                  ) : (
                    <div className="bg-slate-100/90 dark:bg-[#050B18]/70 px-4 py-2 flex items-center justify-between text-xs font-medium text-slate-700 dark:text-[#CBD5E1] border-b border-slate-200 dark:border-white/10">
                      <span>Status: Pending</span>
                      <span className="font-mono tabular-nums text-[#050B18] dark:text-[#E5C67E]">
                        {count} Registered
                      </span>
                    </div>
                  )}
                  <div className="p-5 space-y-2">
                    <p className="text-xs font-medium text-slate-600 dark:text-[#CBD5E1]/90">
                      {evt.category} · <span className="font-mono">{evt.startTime}</span>
                    </p>
                    <h3 className="text-base font-bold text-[#050B18] dark:text-white leading-snug">
                      {evt.title}
                    </h3>
                    <p className="text-xs text-slate-700 dark:text-[#CBD5E1] truncate">
                      {evt.venue}
                    </p>
                  </div>
                </div>
                <div className="px-5 pb-5">
                  <button
                    type="button"
                    onClick={() => onNavigate('events')}
                    className="w-full min-h-[42px] rounded-xl bg-[#050B18] dark:bg-white text-white dark:text-[#050B18] text-xs font-bold hover:opacity-90 transition-opacity"
                  >
                    Open Event &amp; Register
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* Quick Action Modules */}
      <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {[
          {
            title: 'Live Society Polls',
            desc: 'Vote on upcoming venues, timings & cultural themes.',
            icon: BarChart3,
            action: () => onNavigate('hub', 'polls'),
          },
          {
            title: 'Academic Notes Vault',
            desc: 'Download EE & BMET handouts & past papers offline.',
            icon: BookOpen,
            action: () => onNavigate('hub', 'notes'),
          },
          {
            title: 'Society Directory & Pledge',
            desc: 'Meet all 29 organizer roles (inc. Mentor & 12-slot Production) & Pledge.',
            icon: ShieldCheck,
            action: () => onNavigate('directory'),
          },
          isAdmin
            ? {
                title: 'Executive Budget Hub',
                desc: 'Isolated financial ledgers & Faculty Supervisor audit portal.',
                icon: Landmark,
                action: () => onNavigate('budget'),
              }
            : {
                title: 'Event Memories Hub',
                desc: 'Upload, like, and download official EBLITE photos & videos.',
                icon: Camera,
                action: () => onNavigate('hub', 'memories'),
              },
        ].map((card) => {
          const Icon = card.icon;
          return (
            <button
              key={card.title}
              type="button"
              onClick={card.action}
              className="glass-panel rounded-2xl p-5 text-left space-y-2.5 hover:border-[#E5C67E]/50 transition-colors group"
            >
              <div className="w-10 h-10 rounded-xl bg-[#E5C67E]/15 text-[#9A6B16] dark:text-[#E5C67E] border border-[#E5C67E]/30 flex items-center justify-center">
                <Icon className="w-5 h-5" />
              </div>
              <h3 className="text-sm font-bold text-[#050B18] dark:text-white group-hover:text-[#9A6B16] dark:group-hover:text-[#E5C67E] transition-colors">
                {card.title}
              </h3>
              <p className="text-xs text-slate-700 dark:text-[#CBD5E1] leading-relaxed">
                {card.desc}
              </p>
            </button>
          );
        })}
      </section>

      {/* Footer Note */}
      <footer className="pt-4 pb-8 border-t border-slate-200 dark:border-white/10 flex flex-col sm:flex-row items-center justify-between gap-2 text-xs text-slate-600 dark:text-[#CBD5E1]">
        <span className="font-medium">
          EBLITE Society · University of Azad Jammu &amp; Kashmir (UAJK)
        </span>
        <button
          type="button"
          onClick={() => onNavigate('directory')}
          className="inline-flex items-center gap-1.5 text-[#9A6B16] dark:text-[#E5C67E] hover:underline font-semibold"
        >
          <Users className="w-3.5 h-3.5" />
          Executive Contacts &amp; Emergency Helpline
        </button>
      </footer>
    </div>
  );
};
