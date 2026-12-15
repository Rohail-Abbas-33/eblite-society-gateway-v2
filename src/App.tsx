import React, { useEffect, useMemo, useState } from 'react';
import {
  Bell,
  Calendar,
  Compass,
  CreditCard,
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
import { NotificationsDrawer } from './components/NotificationsDrawer';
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
    authLoading,
    userRole,
    isAdmin,
    theme,
    toggleTheme,
    signInWithGoogle,
    signOutUser,
    unreadNotifCount,
    toast,
  } = useGateway();

  const [activeTab, setActiveTab] = useState<ActiveTab>('home');
  const [hubSection, setHubSection] = useState<'polls' | 'memories' | 'notes' | 'feedback'>('polls');
  const [notifOpen, setNotifOpen] = useState(false);

  // Strictly show the Executive Budget & Audit Hub ONLY to President, Vice President, and Supervisor
  const navItems = useMemo(() => {
    if (!isAdmin) return BASE_NAV_ITEMS;
    return [
      ...BASE_NAV_ITEMS,
      { id: 'budget' as ActiveTab, label: 'Budget', icon: Landmark },
    ];
  }, [isAdmin]);

  // Immediately guard against non-admin access if role changes or signs out
  useEffect(() => {
    if (activeTab === 'budget' && !isAdmin) {
      setActiveTab('home');
    }
  }, [activeTab, isAdmin]);

  const handleNavigate = (
    tab: ActiveTab,
    section?: 'polls' | 'memories' | 'notes' | 'feedback'
  ) => {
    if (tab === 'budget' && !isAdmin) return;
    setActiveTab(tab);
    if (section) setHubSection(section);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const isExecutiveRole = userRole !== 'Member';

  return (
    <div className="min-h-screen flex flex-col bg-[#F8FAFC] dark:bg-[#050B18] text-[#050B18] dark:text-white pb-20 md:pb-6 transition-colors duration-200">
      {/* Top Bar (Airy Luminous Frosted Glass, 56px height) */}
      <header className="sticky top-0 z-30 h-14 bg-white/88 dark:bg-[#050B18]/88 backdrop-blur-2xl border-b border-slate-200/90 dark:border-white/10">
        <div className="mx-auto max-w-7xl h-full px-4 sm:px-6 flex items-center justify-between gap-6">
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
              className="w-8 h-8 rounded-lg object-cover bg-[#050B18] ring-1 ring-[#E5C67E]/60"
            />
            <span className="font-display text-base font-bold tracking-tight text-[#050B18] dark:text-white">
              EBLITE Society
            </span>
          </button>

          {/* Zone 2: Desktop Single-Line Text Nav Links */}
          <nav className="hidden md:flex items-center gap-6 text-sm font-medium">
            {navItems.map((item) => {
              const active = activeTab === item.id;
              const isBudgetTab = item.id === 'budget';
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => handleNavigate(item.id)}
                  className={`py-1 whitespace-nowrap shrink-0 transition-colors border-b-2 inline-flex items-center gap-1.5 ${
                    active
                      ? 'text-[#050B18] dark:text-[#E5C67E] border-[#050B18] dark:border-[#E5C67E] font-semibold'
                      : isBudgetTab
                        ? 'text-[#9A6B16] dark:text-[#E5C67E]/85 border-transparent hover:text-[#050B18] dark:hover:text-[#E5C67E]'
                        : 'text-slate-600 dark:text-[#CBD5E1] border-transparent hover:text-[#050B18] dark:hover:text-white'
                  }`}
                >
                  {isBudgetTab && <Landmark className="w-3.5 h-3.5" />}
                  {item.label}
                </button>
              );
            })}
          </nav>

          {/* Zone 3: Primary Action + Compact Utility Triggers */}
          <div className="flex items-center gap-1.5 shrink-0">
            <button
              type="button"
              aria-label="Open Notification Center"
              onClick={() => setNotifOpen(true)}
              className="relative min-h-[40px] min-w-[40px] inline-flex items-center justify-center rounded-xl text-slate-700 dark:text-[#CBD5E1] hover:bg-slate-100 dark:hover:bg-white/10 hover:text-[#050B18] dark:hover:text-white transition-colors"
            >
              <Bell className="w-4 h-4" />
              {unreadNotifCount > 0 && (
                <span className="absolute top-1.5 right-1.5 min-w-[16px] h-4 px-1 rounded-full bg-[#E11D48] text-[10px] font-mono font-bold text-white flex items-center justify-center tabular-nums">
                  {unreadNotifCount}
                </span>
              )}
            </button>

            <button
              type="button"
              aria-label={`Switch to ${theme === 'dark' ? 'light' : 'dark'} mode`}
              onClick={toggleTheme}
              className="min-h-[40px] min-w-[40px] inline-flex items-center justify-center rounded-xl text-slate-700 dark:text-[#CBD5E1] hover:bg-slate-100 dark:hover:bg-white/10 hover:text-[#050B18] dark:hover:text-white transition-colors"
            >
              {theme === 'dark' ? (
                <Sun className="w-4 h-4 text-[#E5C67E]" />
              ) : (
                <Moon className="w-4 h-4 text-[#050B18]" />
              )}
            </button>

            {user ? (
              <button
                type="button"
                onClick={() => void signOutUser()}
                title={`Signed in as ${user.email} (${userRole}) — Click to sign out`}
                className={`min-h-[40px] inline-flex items-center gap-2 rounded-xl px-3 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 border ${
                  isExecutiveRole
                    ? 'bg-[#E5C67E]/15 border-[#E5C67E]/45 text-[#9A6B16] dark:text-[#E5C67E] hover:bg-[#E5C67E]/25'
                    : 'bg-slate-100 dark:bg-white/8 border-slate-200 dark:border-white/15 text-[#050B18] dark:text-white hover:bg-slate-200 dark:hover:bg-white/15'
                }`}
              >
                <span className="hidden sm:inline max-w-[115px] truncate">{userRole}</span>
                <LogOut className="w-3.5 h-3.5" />
              </button>
            ) : (
              <button
                type="button"
                disabled={authLoading}
                onClick={() => void signInWithGoogle()}
                className="min-h-[40px] inline-flex items-center gap-1.5 rounded-xl bg-[#050B18] dark:bg-white px-3.5 text-xs font-bold text-white dark:text-[#050B18] hover:opacity-90 transition-opacity whitespace-nowrap shrink-0"
              >
                <LogIn className="w-3.5 h-3.5" />
                Sign In
              </button>
            )}
          </div>
        </div>
      </header>

      {/* PWA Install Banner & Offline Connectivity Indicator */}
      <PWABanner />

      {/* Main Content Area */}
      <main className="flex-1">
        {activeTab === 'home' && <HomeDashboard onNavigate={handleNavigate} />}
        {activeTab === 'events' && <EventsHub onGoToId={() => handleNavigate('id')} />}
        {activeTab === 'id' && <DigitalIdCard />}
        {activeTab === 'hub' && <CommunityHub initialSection={hubSection} />}
        {activeTab === 'directory' && (
          <SocietyDirectory onGoToProfile={() => handleNavigate('id')} />
        )}
        {activeTab === 'budget' && isAdmin && <ExecutiveBudgetHub />}
      </main>

      {/* Sticky Mobile Bottom Navigation Bar */}
      <nav
        aria-label="Primary mobile navigation"
        className="md:hidden fixed bottom-0 left-0 right-0 z-40 bg-white/92 dark:bg-[#050B18]/92 backdrop-blur-2xl border-t border-slate-200 dark:border-white/12 pb-safe"
      >
        <div
          className={`grid h-15 items-center ${isAdmin ? 'grid-cols-6' : 'grid-cols-5'}`}
        >
          {navItems.map((item) => {
            const Icon = item.icon;
            const active = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => handleNavigate(item.id)}
                className={`min-h-[48px] flex flex-col items-center justify-center gap-0.5 transition-colors ${
                  active
                    ? 'text-[#050B18] dark:text-[#E5C67E] font-semibold'
                    : 'text-slate-600 dark:text-[#CBD5E1]'
                }`}
              >
                <Icon className="w-5 h-5" />
                <span className="text-[10px] tracking-tight whitespace-nowrap">{item.label}</span>
              </button>
            );
          })}
        </div>
      </nav>

      {/* Notification Center Drawer */}
      <NotificationsDrawer open={notifOpen} onClose={() => setNotifOpen(false)} />

      {/* Non-intrusive Toast Notification */}
      {toast && (
        <div
          role="status"
          className={`fixed bottom-20 md:bottom-6 right-4 z-50 max-w-sm rounded-xl px-4 py-3 text-xs font-semibold text-white shadow-2xl border ${
            toast.tone === 'success'
              ? 'bg-emerald-600 border-emerald-400/40'
              : toast.tone === 'error'
                ? 'bg-[#E11D48] border-rose-400/40'
                : 'bg-[#0A1326] border-[#E5C67E]/40'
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
