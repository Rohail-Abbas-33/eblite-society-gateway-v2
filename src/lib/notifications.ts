export type DeviceNotificationState = 'granted' | 'denied' | 'default' | 'unsupported';

export function getDeviceNotificationState(): DeviceNotificationState {
  if (typeof window === 'undefined' || !('Notification' in window)) {
    return 'unsupported';
  }
  return Notification.permission;
}

export async function requestDeviceNotificationPermission(): Promise<DeviceNotificationState> {
  if (typeof window === 'undefined' || !('Notification' in window)) {
    return 'unsupported';
  }
  try {
    const result = await Notification.requestPermission();
    return result;
  } catch {
    return Notification.permission;
  }
}

export async function showDeviceNotification(
  title: string,
  body: string,
  options?: { tag?: string; url?: string }
): Promise<boolean> {
  if (typeof window === 'undefined' || !('Notification' in window)) return false;
  if (Notification.permission !== 'granted') return false;

  const payload: NotificationOptions = {
    body,
    icon: '/pwa-192x192.png',
    badge: '/pwa-192x192.png',
    tag: options?.tag || `eblite-${Date.now()}`,
    data: { url: options?.url || '/' },
  };

  try {
    if ('serviceWorker' in navigator) {
      const registration = await navigator.serviceWorker.ready;
      if (registration && typeof registration.showNotification === 'function') {
        await registration.showNotification(title, payload);
        return true;
      }
    }
  } catch {
    // Fall back to direct Notification constructor on browsers without active SW control
  }

  try {
    new Notification(title, payload);
    return true;
  } catch {
    return false;
  }
}
