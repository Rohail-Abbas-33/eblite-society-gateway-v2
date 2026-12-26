import React, { useEffect, useMemo, useState } from 'react';
import {
  Bell,
  Calendar,
  Compass,
  CreditCard,
  Crown,
  Home,
  Landmark,
  LogIn,
  LogOut,
  Moon,
  Sun,
  Users,
} from 'lucide-react';
import { ErrorBoundary } from './components/ErrorBoundary';
import { GatewayProvider, useGateway } from './context/GatewayContext';
import { PWABanner } from './components/PWABanner';
import { HomeDashboard } from './components/HomeDashboard';
import { EventsHub } from './components/EventsHub';
import { DigitalIdCard } from './components/DigitalIdCard';
import { CommunityHub } from './components/CommunityHub';
import { SocietyDirectory } from './components/SocietyDirectory';
import { ExecutiveBudgetHub } from './components/ExecutiveBudgetHub';
import { SuperAdminPanel } from './components/SuperAdminPanel';
import { NotificationsDrawer } from './components/NotificationsDrawer';
import { AuthModal, VerifyEmailGate } from './components/AuthModal';
import { MemberAvatar } from './components/MemberAvatar';
import { EBLITE_LOGO_URL } from './data/societyData';
import type { ActiveTab } from './types';

const BASE_NAV_ITEMS: Array<{
  id: ActiveTab;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
}> = [
  { id: 'home', label: 'Home', icon: Home },
  { id: 'events', label: 'Events', icon: Calendar },
  { id: 'id', label: '3D ID', icon: CreditCard },
  { id: 'hub', label: 'Hub', icon: Compass },
  { id: 'directory', label: 'Directory', icon: Users },
];

const GatewayShell: React.FC = () => {
  const {
    user,
    profile,
    authLoading,
    userRole,
    isSuperAdmin,
    canAccessBudget,
    resolveMemberAvatar,
    theme,
    toggleTheme,
    largeText,
    toggleLargeText,
    openAuthModal,
    needsEmailVerification,
    signOutUser,
    unreadNotifCount,
    pendingRoleRequestsCount,
    toast,
  } = useGateway();

  const [activeTab, setActiveTab] = useState<ActiveTab>('home');
  const [hubSection, setHubSection] = useState<
    'polls' | 'memories' | 'notes' | 'gpa' | 'workspace' | 'feedback'
  >('polls');
  const [notifOpen, setNotifOpen] = useState(false);

  // Show Budget to Executive Admins & Finance Team, and Super Admin ONLY to verified abbasrohail106@gmail.com
  const navItems = useMemo(() => {
    const items = [...BASE_NAV_ITEMS];
    if (canAccessBudget) {
      items.push({ id: 'budget' as ActiveTab, label: 'Budget', icon: Landmark });
    }
    if (isSuperAdmin) {
      items.push({ id: 'superadmin' as ActiveTab, label: 'Super Admin', icon: Crown });
    }
    return items;
  }, [canAccessBudget, isSuperAdmin]);

  // Immediately guard against unauthorized tab access if role changes or signs out
  useEffect(() => {
    if (activeTab === 'budget' && !canAccessBudget) {
      setActiveTab('home');
    }
    if (activeTab === 'superadmin' && !isSuperAdmin) {
      setActiveTab('home');
    }
  }, [activeTab, canAccessBudget, isSuperAdmin]);

  const handleNavigate = (
    tab: ActiveTab,
    section?: 'polls' | 'memories' | 'notes' | 'gpa' | 'workspace' | 'feedback'
  ) => {
    if (tab === 'budget' && !canAccessBudget) return;
    if (tab === 'superadmin' && !isSuperAdmin) return;
    setActiveTab(tab);
    if (section) setHubSection(section);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const bellBadgeCount = unreadNotifCount + (isSuperAdmin ? pendingRoleRequestsCount : 0);
  const isExecutiveRole = isSuperAdmin || userRole !== 'Member';
  const displayRoleLabel = isSuperAdmin && userRole === 'Member' ? 'Super Admin' : userRole;

  return (
    <div className="min-h-screen overflow-x-hidden flex flex-col bg-[#F8FAFC] dark:bg-[#050B18] text-[#050B18] dark:text-[#F8FAFC] pb-24 lg:pb-8 transition-colors duration-200">
      {/* Top Bar (Airy Luminous Frosted Glass) */}
      <header className="sticky top-0 z-30 min-h-[60px] bg-white/92 dark:bg-[#050B18]/92 backdrop-blur-2xl border-b border-slate-200/90 dark:border-white/15">
        <div className="mx-auto max-w-7xl min-h-[60px] px-4 sm:px-6 flex items-center justify-between gap-4">
          {/* Zone 1: Brand Emblem + Single-Line Royal Wordmark */}
          <button
            type="button"
            onClick={() => handleNavigate('home')}
            className="flex items-center gap-2.5 whitespace-nowrap shrink-0 focus:outline-none"
          >
            <img
              src={EBLITE_LOGO_URL}
              alt="EBLITE Logo"
              referrerPolicy="no-referrer"
              className="w-9 h-9 rounded-lg object-cover bg-[#050B18] ring-1 ring-[#E5C67E]/60"
            />
            <span className="font-display text-lg font-bold tracking-tight text-[#050B18] dark:text-white">
              EBLITE Society
            </span>
          </button>

          {/* Zone 2: Desktop Single-Line Text Nav Links */}
          {!needsEmailVerification && (
            <nav className="hidden lg:flex items-center gap-5 text-sm font-semibold">
              {navItems.map((item) => {
                const active = activeTab === item.id;
                const isBudgetTab = item.id === 'budget';
                const isSuperAdminTab = item.id === 'superadmin';
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => handleNavigate(item.id)}
                    className={`py-1.5 whitespace-nowrap shrink-0 transition-colors border-b-2 inline-flex items-center gap-1.5 ${
                      active
                        ? 'text-[#050B18] dark:text-[#E5C67E] border-[#050B18] dark:border-[#E5C67E] font-bold'
                        : isBudgetTab || isSuperAdminTab
                          ? 'text-[#9A6B16] dark:text-[#E5C67E] border-transparent hover:text-[#050B18] dark:hover:text-white'
                          : 'text-slate-700 dark:text-[#E2E8F0] border-transparent hover:text-[#050B18] dark:hover:text-white'
                    }`}
                  >
                    {isBudgetTab && <Landmark className="w-4 h-4" />}
                    {isSuperAdminTab && <Crown className="w-4 h-4" />}
                    {item.label}
                    {isSuperAdminTab && pendingRoleRequestsCount > 0 && (
                      <span className="min-w-[20px] h-5 px-1.5 rounded-full bg-[#E11D48] text-[13px] font-mono font-bold text-white inline-flex items-center justify-center tabular-nums">
                        {pendingRoleRequestsCount}
                      </span>
                    )}
                  </button>
                );
              })}
            </nav>
          )}

          {/* Zone 3: Primary Action + Accessibility & Utility Triggers */}
          <div className="flex items-center gap-1.5 shrink-0">
            {!needsEmailVerification && (
              <button
                type="button"
                aria-label="Open Notification Center"
                onClick={() => setNotifOpen(true)}
                className="relative min-h-[42px] min-w-[42px] inline-flex items-center justify-center rounded-xl text-slate-800 dark:text-[#E2E8F0] hover:bg-slate-100 dark:hover:bg-white/10 hover:text-[#050B18] dark:hover:text-white transition-colors"
              >
                <Bell className="w-5 h-5" />
                {bellBadgeCount > 0 && (
                  <span className="absolute top-1 right-1 min-w-[20px] h-5 px-1 rounded-full bg-[#E11D48] text-[13px] font-mono font-bold text-white flex items-center justify-center tabular-nums">
                    {bellBadgeCount}
                  </span>
                )}
              </button>
            )}

            {/* One-tap A+ Large Text Accessibility Toggle */}
            <button
              type="button"
              aria-pressed={largeText}
              aria-label={largeText ? 'Disable Large Text mode' : 'Enable Large Text mode (120%)'}
              title={
                largeText
                  ? 'Large Text is ON (120%) — Click to return to standard size'
                  : 'Large Text (A+) — Increase text size for easier reading'
              }
              onClick={toggleLargeText}
              className={`min-h-[42px] min-w-[44px] px-2.5 inline-flex items-center justify-center rounded-xl text-sm font-bold transition-colors border whitespace-nowrap ${
                largeText
                  ? 'bg-[#050B18] dark:bg-[#E5C67E] text-white dark:text-[#050B18] border-[#050B18] dark:border-[#E5C67E] shadow-sm'
                  : 'bg-slate-100 dark:bg-white/10 border-slate-300 dark:border-white/20 text-[#050B18] dark:text-[#F8FAFC] hover:bg-slate-200 dark:hover:bg-white/15'
              }`}
            >
              A+
            </button>

            <button
              type="button"
              aria-label={`Switch to ${theme === 'dark' ? 'light' : 'dark'} mode`}
              onClick={toggleTheme}
              className="min-h-[42px] min-w-[42px] inline-flex items-center justify-center rounded-xl text-slate-800 dark:text-[#E2E8F0] hover:bg-slate-100 dark:hover:bg-white/10 hover:text-[#050B18] dark:hover:text-white transition-colors"
            >
              {theme === 'dark' ? (
                <Sun className="w-5 h-5 text-[#E5C67E]" />
              ) : (
                <Moon className="w-5 h-5 text-[#050B18]" />
              )}
            </button>

            {user ? (
              <button
                type="button"
                onClick={() => void signOutUser()}
                title={`Signed in as ${user.email} (${needsEmailVerification ? 'Unverified' : userRole}) — Click to sign out`}
                className={`min-h-[42px] inline-flex items-center gap-2 rounded-xl pl-1.5 pr-3 text-sm font-semibold transition-colors whitespace-nowrap shrink-0 border ${
                  isExecutiveRole && !needsEmailVerification
                    ? 'bg-[#E5C67E]/15 border-[#E5C67E]/50 text-[#9A6B16] dark:text-[#E5C67E] hover:bg-[#E5C67E]/25'
                    : 'bg-slate-100 dark:bg-white/10 border-slate-300 dark:border-white/20 text-[#050B18] dark:text-white hover:bg-slate-200 dark:hover:bg-white/15'
                }`}
              >
                <MemberAvatar
                  src={resolveMemberAvatar(user.uid, profile?.photoURL || user.photoURL)}
                  name={profile?.studentName || user.displayName || user.email || 'Member'}
                  size="xs"
                  variant={isExecutiveRole && !needsEmailVerification ? 'executive' : 'member'}
                />
                <span className="hidden sm:inline max-w-[130px] truncate">
                  {needsEmailVerification ? 'Verify Email' : displayRoleLabel}
                </span>
                <LogOut className="w-4 h-4" />
              </button>
            ) : (
              <button
                type="button"
                disabled={authLoading}
                onClick={() => openAuthModal('signin')}
                className="min-h-[42px] inline-flex items-center gap-2 rounded-xl bg-[#050B18] dark:bg-white px-4 text-sm font-bold text-white dark:text-[#050B18] hover:opacity-90 transition-opacity whitespace-nowrap shrink-0"
              >
                <LogIn className="w-4 h-4" />
                Sign In
              </button>
            )}
          </div>
        </div>
      </header>

      {/* PWA Install Banner & Offline Connectivity Indicator */}
      {!needsEmailVerification && <PWABanner />}

      {/* Main Content Area (Gated by VerifyEmailGate for unverified Email/Password accounts) */}
      <main className="flex-1">
        {needsEmailVerification ? (
          <VerifyEmailGate />
        ) : (
          <>
            {activeTab === 'home' && <HomeDashboard onNavigate={handleNavigate} />}
            {activeTab === 'events' && <EventsHub onGoToId={() => handleNavigate('id')} />}
            {activeTab === 'id' && <DigitalIdCard />}
            {activeTab === 'hub' && (
              <CommunityHub
                initialSection={hubSection}
                onOpenBudget={() => handleNavigate('budget')}
              />
            )}
            {activeTab === 'directory' && (
              <SocietyDirectory
                onGoToProfile={() => handleNavigate('id')}
                onOpenBudget={() => handleNavigate('budget')}
              />
            )}
            {activeTab === 'budget' && canAccessBudget && <ExecutiveBudgetHub />}
            {activeTab === 'superadmin' && isSuperAdmin && <SuperAdminPanel />}
          </>
        )}
      </main>

      {/* Sticky Mobile Bottom Navigation Bar */}
      {!needsEmailVerification && (
        <nav
          aria-label="Primary mobile navigation"
          className="lg:hidden fixed bottom-0 left-0 right-0 z-40 bg-white/95 dark:bg-[#050B18]/95 backdrop-blur-2xl border-t border-slate-200 dark:border-white/15 pb-safe overflow-x-hidden"
        >
          <div
            className={`grid min-h-[64px] items-center ${
              isSuperAdmin && canAccessBudget
                ? 'grid-cols-7'
                : isSuperAdmin || canAccessBudget
                  ? 'grid-cols-6'
                  : 'grid-cols-5'
            }`}
          >
            {navItems.map((item) => {
              const Icon = item.icon;
              const active = activeTab === item.id;
              const isSuperAdminTab = item.id === 'superadmin';
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => handleNavigate(item.id)}
                  className={`relative min-h-[52px] min-w-0 px-0.5 flex flex-col items-center justify-center gap-0.5 transition-colors ${
                    active
                      ? 'text-[#050B18] dark:text-[#E5C67E] font-bold'
                      : 'text-slate-700 dark:text-[#E2E8F0] font-medium'
                  }`}
                >
                  <Icon className="w-5 h-5 shrink-0" />
                  <span className="text-[10px] sm:text-xs tracking-tight whitespace-nowrap truncate max-w-full">
                    {isSuperAdminTab ? 'Admin' : item.id === 'directory' ? 'Dir.' : item.label}
                  </span>
                  {isSuperAdminTab && pendingRoleRequestsCount > 0 && (
                    <span className="absolute top-1 right-1 min-w-[17px] h-[17px] px-1 rounded-full bg-[#E11D48] text-[10px] font-mono font-bold text-white flex items-center justify-center tabular-nums">
                      {pendingRoleRequestsCount}
                    </span>
                  )}
                </button>
              );
            })}
          </div>
        </nav>
      )}

      {/* Authentication Modal (Continue with Google primary + Email/Password tabs) */}
      <AuthModal />

      {/* Notification Center Drawer */}
      {!needsEmailVerification && (
        <NotificationsDrawer
          open={notifOpen}
          onClose={() => setNotifOpen(false)}
          onOpenSuperAdmin={
            isSuperAdmin
              ? () => {
                  setNotifOpen(false);
                  handleNavigate('superadmin');
                }
              : undefined
          }
        />
      )}

      {/* Non-intrusive Toast Notification */}
      {toast && (
        <div
          role="status"
          className={`fixed bottom-20 md:bottom-6 right-4 z-50 max-w-md rounded-xl px-4 py-3.5 text-sm font-semibold text-white shadow-2xl border ${
            toast.tone === 'success'
              ? 'bg-emerald-600 border-emerald-400/50'
              : toast.tone === 'error'
                ? 'bg-[#E11D48] border-rose-400/50'
                : 'bg-[#0A1326] border-[#E5C67E]/50'
          }`}
        >
          {toast.text}
        </div>
      )}
    </div>
  );
};

export default function App() {
  return (
    <ErrorBoundary>
      <GatewayProvider>
        <GatewayShell />
      </GatewayProvider>
    </ErrorBoundary>
  );
}
