import React, { useEffect, useState } from 'react';
import { Bell, BellRing, CheckCheck, Crown, Megaphone, X } from 'lucide-react';
import { useGateway } from '../context/GatewayContext';
import {
  getDeviceNotificationState,
  requestDeviceNotificationPermission,
  showDeviceNotification,
  type DeviceNotificationState,
} from '../lib/notifications';

interface Props {
  open: boolean;
  onClose: () => void;
  onOpenSuperAdmin?: () => void;
}

export const NotificationsDrawer: React.FC<Props> = ({ open, onClose, onOpenSuperAdmin }) => {
  const {
    notifications,
    isSuperAdmin,
    isAdmin,
    userRole,
    pendingRoleRequestsCount,
    publishNotificationAdmin,
    markAllNotificationsRead,
    showToast,
  } = useGateway();

  const [title, setTitle] = useState('');
  const [body, setBody] = useState('');
  const [category, setCategory] = useState<
    'Event Alert' | 'Announcement' | 'Poll' | 'Academic' | 'Urgent'
  >('Event Alert');
  const [sending, setSending] = useState(false);
  const [permState, setPermState] = useState<DeviceNotificationState>(() =>
    getDeviceNotificationState()
  );

  useEffect(() => {
    if (open) {
      setPermState(getDeviceNotificationState());
    }
  }, [open]);

  if (!open) return null;

  const handleEnableDeviceAlerts = async () => {
    const next = await requestDeviceNotificationPermission();
    setPermState(next);
    if (next === 'granted') {
      showToast('Mobile alerts enabled! You will receive new EBLITE announcements.', 'success');
      void showDeviceNotification(
        'EBLITE Mobile Alerts Enabled',
        'You will now receive instant official announcements on this device.',
        { tag: 'eblite-alerts-ready', url: '/' }
      );
    } else if (next === 'denied') {
      showToast('Notifications blocked in browser settings. Enable them to get mobile alerts.', 'info');
    }
  };

  const handleBroadcast = async (e: React.FormEvent) => {
    e.preventDefault();
    setSending(true);
    try {
      await publishNotificationAdmin({ title, body, category });
      setTitle('');
      setBody('');
    } finally {
      setSending(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex justify-end bg-black/70 backdrop-blur-md">
      <div className="w-full max-w-md h-full bg-white/95 dark:bg-[#071022]/95 backdrop-blur-2xl border-l border-slate-200 dark:border-white/12 shadow-2xl flex flex-col">
        <div className="p-5 border-b border-slate-200 dark:border-white/10 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <Bell className="w-5 h-5 text-[#9A7426] dark:text-[#E5C67E]" />
            <div>
              <h2 className="font-display text-base font-bold text-[#050B18] dark:text-white">
                Notification Center
              </h2>
              <p className="text-xs text-slate-600 dark:text-[#CBD5E1]">
                Official EBLITE alerts &amp; announcements
              </p>
            </div>
          </div>
          <div className="flex items-center gap-1">
            <button
              type="button"
              onClick={markAllNotificationsRead}
              className="min-h-[38px] inline-flex items-center gap-1 rounded-lg px-2.5 text-xs font-semibold text-[#9A7426] dark:text-[#E5C67E] hover:bg-[#E5C67E]/15"
            >
              <CheckCheck className="w-4 h-4" />
              Read All
            </button>
            <button
              type="button"
              aria-label="Close notifications"
              onClick={onClose}
              className="min-h-[40px] min-w-[40px] inline-flex items-center justify-center rounded-xl text-slate-600 dark:text-[#CBD5E1] hover:bg-slate-100 dark:hover:bg-white/10"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        <div className="flex-1 overflow-y-auto p-5 space-y-5">
          {/* Device / Mobile Push Alert Permission Banner */}
          <div className="rounded-2xl bg-[#E5C67E]/10 border border-[#E5C67E]/30 p-3.5 flex items-center justify-between gap-3">
            <div className="min-w-0">
              <p className="text-xs font-bold text-[#050B18] dark:text-white inline-flex items-center gap-1.5">
                <BellRing className="w-4 h-4 text-[#9A6B16] dark:text-[#E5C67E] shrink-0" />
                Mobile Device Alerts
              </p>
              <p className="text-[11px] text-slate-700 dark:text-[#CBD5E1] mt-0.5">
                {permState === 'granted'
                  ? 'Active on this device via Service Worker.'
                  : permState === 'denied'
                    ? 'Blocked — enable in browser site settings.'
                    : permState === 'unsupported'
                      ? 'Install as Home Screen app on iOS/mobile to enable alerts.'
                      : 'Get instant alerts when official notices are posted.'}
              </p>
            </div>
            {permState === 'default' && (
              <button
                type="button"
                onClick={handleEnableDeviceAlerts}
                className="min-h-[38px] px-3 rounded-xl bg-[#050B18] dark:bg-[#E5C67E] text-white dark:text-[#050B18] text-xs font-bold whitespace-nowrap shrink-0"
              >
                Enable
              </button>
            )}
            {permState === 'granted' && (
              <span className="text-[11px] font-mono font-bold text-emerald-700 dark:text-emerald-300 shrink-0">
                ON
              </span>
            )}
          </div>

          {isSuperAdmin && pendingRoleRequestsCount > 0 && (
            <div className="rounded-2xl bg-[#E11D48]/10 border border-[#E11D48]/40 p-4 space-y-2.5">
              <div className="flex items-center justify-between gap-2">
                <span className="inline-flex items-center gap-1.5 text-xs font-bold text-[#E11D48] dark:text-[#FB7185]">
                  <Crown className="w-4 h-4" />
                  Super Admin Action Required
                </span>
                <span className="rounded-full bg-[#E11D48] px-2 py-0.5 font-mono text-[13px] font-bold text-white tabular-nums">
                  {pendingRoleRequestsCount} Pending
                </span>
              </div>
              <p className="text-xs text-slate-700 dark:text-[#E2E8F0] leading-relaxed">
                {pendingRoleRequestsCount} executive role approval{' '}
                {pendingRoleRequestsCount === 1 ? 'request is' : 'requests are'} waiting for your review.
              </p>
              {onOpenSuperAdmin && (
                <button
                  type="button"
                  onClick={onOpenSuperAdmin}
                  className="w-full min-h-[40px] rounded-xl bg-[#E11D48] hover:bg-[#BE123C] text-xs font-bold text-white transition-colors"
                >
                  Open Super Admin Approval Queue
                </button>
              )}
            </div>
          )}

          {isAdmin && (
            <form
              onSubmit={handleBroadcast}
              className="rounded-2xl bg-slate-50 dark:bg-white/5 border border-slate-200 dark:border-[#E5C67E]/30 p-4 space-y-3"
            >
              <div className="flex items-center gap-2 text-xs font-bold text-[#9A7426] dark:text-[#E5C67E]">
                <Megaphone className="w-4 h-4" />
                Broadcast Official Alert ({userRole})
              </div>
              <select
                value={category}
                onChange={(e) =>
                  setCategory(
                    e.target.value as
                      | 'Event Alert'
                      | 'Announcement'
                      | 'Poll'
                      | 'Academic'
                      | 'Urgent'
                  )
                }
                className="w-full min-h-[40px] rounded-xl bg-white dark:bg-[#050B18]/80 border border-slate-300 dark:border-white/15 px-3 text-xs text-[#050B18] dark:text-white"
              >
                {(['Event Alert', 'Announcement', 'Poll', 'Academic', 'Urgent'] as const).map(
                  (c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  )
                )}
              </select>
              <input
                type="text"
                required
                maxLength={140}
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="Alert headline..."
                className="w-full min-h-[40px] rounded-xl bg-white dark:bg-[#050B18]/80 border border-slate-300 dark:border-white/15 px-3 text-xs text-[#050B18] dark:text-white"
              />
              <textarea
                rows={2}
                required
                maxLength={600}
                value={body}
                onChange={(e) => setBody(e.target.value)}
                placeholder="Announcement message for EE & BMET students..."
                className="w-full rounded-xl bg-white dark:bg-[#050B18]/80 border border-slate-300 dark:border-white/15 p-3 text-xs text-[#050B18] dark:text-white"
              />
              <button
                type="submit"
                disabled={sending}
                className="w-full min-h-[40px] rounded-xl bg-[#050B18] dark:bg-white text-white dark:text-[#050B18] text-xs font-semibold hover:opacity-90 disabled:opacity-50"
              >
                {sending ? 'Broadcasting...' : 'Send Notification'}
              </button>
            </form>
          )}

          {notifications.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-slate-300 dark:border-white/15 p-8 text-center space-y-2">
              <Bell className="w-7 h-7 mx-auto text-[#9A7426] dark:text-[#E5C67E]" />
              <p className="text-sm font-bold text-[#050B18] dark:text-white">
                No announcements yet
              </p>
              <p className="text-xs text-slate-600 dark:text-[#CBD5E1]">
                Official alerts broadcast by the EBLITE Executive Council will appear here.
              </p>
            </div>
          ) : (
            <div className="space-y-3">
              {notifications.map((n) => (
                <div
                  key={n.id}
                  className="rounded-2xl border border-slate-200 dark:border-white/12 bg-white dark:bg-white/5 p-4 space-y-1.5"
                >
                  <div className="flex items-center justify-between text-xs">
                    <span
                      className={`font-bold ${
                        n.category === 'Urgent'
                          ? 'text-[#E11D48] dark:text-[#FB7185]'
                          : 'text-[#050B18] dark:text-white'
                      }`}
                    >
                      {n.category}
                    </span>
                    <span className="font-semibold text-[#9A7426] dark:text-[#E5C67E]">
                      {n.createdByRole}
                    </span>
                  </div>
                  <h3 className="text-sm font-bold text-[#050B18] dark:text-white">{n.title}</h3>
                  <p className="text-xs text-slate-700 dark:text-[#CBD5E1] leading-relaxed">
                    {n.body}
                  </p>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
