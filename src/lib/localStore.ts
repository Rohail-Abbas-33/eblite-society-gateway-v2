import type { EventRegistration, UserProfile } from '../types';

const STORAGE_KEYS = {
  LAST_USER: 'eblite_gateway_last_user_v1',
  PROFILES_BY_UID: 'eblite_gateway_profiles_v1',
  REGISTRATIONS_BY_UID: 'eblite_gateway_registrations_v1',
  EVENT_COUNTS: 'eblite_gateway_event_counts_v1',
  VOTED_POLLS: 'eblite_gateway_voted_polls_v1',
  LIKED_MEMORIES: 'eblite_gateway_liked_memories_v1',
  OFFLINE_NOTES: 'eblite_gateway_offline_notes_v1',
  READ_NOTIFICATIONS: 'eblite_gateway_read_notifs_v1',
  THEME: 'eblite_gateway_theme_v1',
  LARGE_TEXT: 'eblite_gateway_large_text_v1',
} as const;

function safeRead<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

function safeWrite<T>(key: string, value: T): void {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // Ignore storage quota errors gracefully
  }
}

export const localVault = {
  getTheme(): 'dark' | 'light' {
    const saved = safeRead<'dark' | 'light' | null>(STORAGE_KEYS.THEME, null);
    if (saved === 'dark' || saved === 'light') return saved;
    return 'dark';
  },

  setTheme(theme: 'dark' | 'light'): void {
    safeWrite(STORAGE_KEYS.THEME, theme);
  },

  getLargeText(): boolean {
    return safeRead<boolean>(STORAGE_KEYS.LARGE_TEXT, false);
  },

  setLargeText(enabled: boolean): void {
    safeWrite(STORAGE_KEYS.LARGE_TEXT, enabled);
  },

  saveLastUser(summary: { uid: string; email: string; displayName: string; photoURL: string }): void {
    safeWrite(STORAGE_KEYS.LAST_USER, summary);
  },

  getLastUser(): { uid: string; email: string; displayName: string; photoURL: string } | null {
    return safeRead(STORAGE_KEYS.LAST_USER, null);
  },

  saveProfile(uid: string, profile: UserProfile): void {
    const all = safeRead<Record<string, UserProfile>>(STORAGE_KEYS.PROFILES_BY_UID, {});
    all[uid] = profile;
    safeWrite(STORAGE_KEYS.PROFILES_BY_UID, all);
  },

  getProfile(uid: string): UserProfile | null {
    const all = safeRead<Record<string, UserProfile>>(STORAGE_KEYS.PROFILES_BY_UID, {});
    return all[uid] ?? null;
  },

  getAnyCachedProfile(): UserProfile | null {
    const last = this.getLastUser();
    if (last?.uid) {
      const p = this.getProfile(last.uid);
      if (p) return p;
    }
    const all = safeRead<Record<string, UserProfile>>(STORAGE_KEYS.PROFILES_BY_UID, {});
    const keys = Object.keys(all);
    return keys.length > 0 ? all[keys[0]] : null;
  },

  saveRegistrations(uid: string, regs: EventRegistration[]): void {
    const all = safeRead<Record<string, EventRegistration[]>>(STORAGE_KEYS.REGISTRATIONS_BY_UID, {});
    all[uid] = regs;
    safeWrite(STORAGE_KEYS.REGISTRATIONS_BY_UID, all);
  },

  getRegistrations(uid: string): EventRegistration[] {
    const all = safeRead<Record<string, EventRegistration[]>>(STORAGE_KEYS.REGISTRATIONS_BY_UID, {});
    return all[uid] ?? [];
  },

  saveEventCounts(counts: Record<string, number>): void {
    safeWrite(STORAGE_KEYS.EVENT_COUNTS, counts);
  },

  getEventCounts(): Record<string, number> {
    return safeRead<Record<string, number>>(STORAGE_KEYS.EVENT_COUNTS, {});
  },

  getVotedPolls(uid: string): Record<string, number> {
    const all = safeRead<Record<string, Record<string, number>>>(STORAGE_KEYS.VOTED_POLLS, {});
    return all[uid] ?? {};
  },

  saveVotedPoll(uid: string, pollId: string, optionIndex: number): void {
    const all = safeRead<Record<string, Record<string, number>>>(STORAGE_KEYS.VOTED_POLLS, {});
    if (!all[uid]) all[uid] = {};
    all[uid][pollId] = optionIndex;
    safeWrite(STORAGE_KEYS.VOTED_POLLS, all);
  },

  getLikedMemories(uid: string): string[] {
    const all = safeRead<Record<string, string[]>>(STORAGE_KEYS.LIKED_MEMORIES, {});
    return all[uid] ?? [];
  },

  saveLikedMemories(uid: string, ids: string[]): void {
    const all = safeRead<Record<string, string[]>>(STORAGE_KEYS.LIKED_MEMORIES, {});
    all[uid] = ids;
    safeWrite(STORAGE_KEYS.LIKED_MEMORIES, all);
  },

  getOfflineNoteIds(): string[] {
    return safeRead<string[]>(STORAGE_KEYS.OFFLINE_NOTES, []);
  },

  markNoteOffline(id: string): void {
    const existing = this.getOfflineNoteIds();
    if (!existing.includes(id)) {
      safeWrite(STORAGE_KEYS.OFFLINE_NOTES, [...existing, id]);
    }
  },

  getReadNotificationIds(): string[] {
    return safeRead<string[]>(STORAGE_KEYS.READ_NOTIFICATIONS, []);
  },

  markNotificationsRead(ids: string[]): void {
    const existing = new Set(this.getReadNotificationIds());
    ids.forEach((id) => existing.add(id));
    safeWrite(STORAGE_KEYS.READ_NOTIFICATIONS, Array.from(existing));
  },

  purgeUser(uid: string): void {
    try {
      const profiles = safeRead<Record<string, UserProfile>>(STORAGE_KEYS.PROFILES_BY_UID, {});
      delete profiles[uid];
      delete profiles['offline-local-student'];
      safeWrite(STORAGE_KEYS.PROFILES_BY_UID, profiles);

      const regs = safeRead<Record<string, EventRegistration[]>>(
        STORAGE_KEYS.REGISTRATIONS_BY_UID,
        {}
      );
      delete regs[uid];
      safeWrite(STORAGE_KEYS.REGISTRATIONS_BY_UID, regs);

      const polls = safeRead<Record<string, Record<string, number>>>(STORAGE_KEYS.VOTED_POLLS, {});
      delete polls[uid];
      safeWrite(STORAGE_KEYS.VOTED_POLLS, polls);

      const likes = safeRead<Record<string, string[]>>(STORAGE_KEYS.LIKED_MEMORIES, {});
      delete likes[uid];
      safeWrite(STORAGE_KEYS.LIKED_MEMORIES, likes);

      const last = this.getLastUser();
      if (!last || last.uid === uid) {
        localStorage.removeItem(STORAGE_KEYS.LAST_USER);
      }

      localStorage.removeItem(STORAGE_KEYS.OFFLINE_NOTES);
      localStorage.removeItem(STORAGE_KEYS.READ_NOTIFICATIONS);
    } catch {
      // Ignore storage cleanup errors
    }
  },
};

// IndexedDB Blob Vault for offline media & study material uploads/downloads
const IDB_NAME = 'eblite_offline_media_db';
const IDB_STORE = 'blobs';

function openMediaDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open(IDB_NAME, 1);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains(IDB_STORE)) {
        db.createObjectStore(IDB_STORE);
      }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

export async function saveLocalBlob(id: string, blob: Blob): Promise<void> {
  const db = await openMediaDb();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(IDB_STORE, 'readwrite');
    tx.objectStore(IDB_STORE).put(blob, id);
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
  });
}

export async function getLocalBlob(id: string): Promise<Blob | null> {
  try {
    const db = await openMediaDb();
    return await new Promise((resolve, reject) => {
      const tx = db.transaction(IDB_STORE, 'readonly');
      const req = tx.objectStore(IDB_STORE).get(id);
      req.onsuccess = () => resolve((req.result as Blob | undefined) ?? null);
      req.onerror = () => reject(req.error);
    });
  } catch {
    return null;
  }
}

export async function clearOfflineMediaDb(): Promise<void> {
  try {
    if (typeof indexedDB === 'undefined') return;
    const db = await openMediaDb();
    await new Promise<void>((resolve) => {
      const tx = db.transaction(IDB_STORE, 'readwrite');
      tx.objectStore(IDB_STORE).clear();
      tx.oncomplete = () => {
        db.close();
        resolve();
      };
      tx.onerror = () => {
        db.close();
        resolve();
      };
    });
  } catch {
    // Ignore IndexedDB cleanup errors gracefully
  }
}

export function formatCnicInput(raw: string): string {
  const digits = raw.replace(/\D/g, '').slice(0, 13);
  if (digits.length <= 5) return digits;
  if (digits.length <= 12) return `${digits.slice(0, 5)}-${digits.slice(5)}`;
  return `${digits.slice(0, 5)}-${digits.slice(5, 12)}-${digits.slice(12)}`;
}

export function isValidCnic(cnic: string): boolean {
  return /^\d{5}-\d{7}-\d$/.test(cnic.trim());
}

export function maskCnic(cnic: string): string {
  const trimmed = cnic.trim();
  if (/^\d{5}-\*{7}-\d$/.test(trimmed)) return trimmed;
  const digits = trimmed.replace(/\D/g, '');
  if (digits.length !== 13) return '*****-*******-*';
  return `${digits.slice(0, 5)}-*******-${digits.slice(12)}`;
}

export function parseSessionFromRollNumber(rollNumber: string): {
  isValid: boolean;
  startYear: number | null;
  endYear: number | null;
  sessionSpan: string;
  detectedDepartment: 'EE' | 'BMET' | null;
} {
  const normalized = rollNumber.trim().toUpperCase();
  const match = normalized.match(/^(\d{2})-(EE|BMET)-(\d{1,4})$/);
  if (!match) {
    const prefixMatch = normalized.match(/^(\d{2})/);
    if (prefixMatch) {
      const yy = parseInt(prefixMatch[1], 10);
      if (yy >= 15 && yy <= 40) {
        const startYear = 2000 + yy;
        const endYear = startYear + 4;
        return {
          isValid: false,
          startYear,
          endYear,
          sessionSpan: `${startYear} - ${endYear}`,
          detectedDepartment: normalized.includes('BMET')
            ? 'BMET'
            : normalized.includes('EE')
              ? 'EE'
              : null,
        };
      }
    }
    return {
      isValid: false,
      startYear: null,
      endYear: null,
      sessionSpan: '',
      detectedDepartment: null,
    };
  }
  const startYear = 2000 + parseInt(match[1], 10);
  const endYear = startYear + 4;
  return {
    isValid: true,
    startYear,
    endYear,
    sessionSpan: `${startYear} - ${endYear}`,
    detectedDepartment: match[2] as 'EE' | 'BMET',
  };
}

export function generatePassCode(eventId: string, rollNumber: string): string {
  const evtCode = eventId.replace(/[^a-zA-Z0-9]/g, '').toUpperCase().slice(0, 6);
  const rollCode = rollNumber.replace(/[^a-zA-Z0-9]/g, '').toUpperCase().slice(0, 8);
  const rand = Math.random().toString(36).substring(2, 6).toUpperCase();
  return `EBL-${evtCode}-${rollCode}-${rand}`;
}

/**
 * Compresses an uploaded event banner image to a clean 16:9-friendly JPEG data URL
 * strictly bounded below 240 KB so it syncs reliably via Firestore & offline cache.
 */
export async function compressBannerImage(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Could not read selected image file.'));
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error('Selected file is not a valid image.'));
      img.onload = () => {
        const maxWidth = 960;
        const maxHeight = 460;
        let width = img.width;
        let height = img.height;
        const scale = Math.min(1, maxWidth / width, maxHeight / height);
        width = Math.max(1, Math.round(width * scale));
        height = Math.max(1, Math.round(height * scale));

        const canvas = document.createElement('canvas');
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          reject(new Error('Canvas rendering unavailable.'));
          return;
        }
        ctx.fillStyle = '#050B18';
        ctx.fillRect(0, 0, width, height);
        ctx.drawImage(img, 0, 0, width, height);

        let quality = 0.78;
        let dataUrl = canvas.toDataURL('image/jpeg', quality);
        while (dataUrl.length > 260000 && quality > 0.35) {
          quality -= 0.1;
          dataUrl = canvas.toDataURL('image/jpeg', quality);
        }
        if (dataUrl.length > 290000) {
          reject(new Error('Banner image is too large even after compression. Choose a smaller image.'));
          return;
        }
        resolve(dataUrl);
      };
      img.src = String(reader.result);
    };
    reader.readAsDataURL(file);
  });
}

/**
 * Center-crops and compresses an uploaded profile picture (PNG/JPG/WebP) into a crisp
 * square JPEG/WebP base64 data URL strictly bounded under 150 KB (~145,000 chars)
 * for lightweight Firestore sync in memberAvatars/{uid}.
 */
export async function compressAvatarImage(file: File): Promise<string> {
  if (!file.type.startsWith('image/')) {
    throw new Error('Please choose a valid PNG, JPG, or WebP image.');
  }

  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Could not read the selected image file.'));
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error('Selected file is not a valid image.'));
      img.onload = () => {
        const minSide = Math.min(img.width, img.height);
        const sx = Math.max(0, Math.floor((img.width - minSide) / 2));
        const sy = Math.max(0, Math.floor((img.height - minSide) / 2));

        const renderSquare = (dim: number, mime: 'image/webp' | 'image/jpeg', quality: number) => {
          const canvas = document.createElement('canvas');
          canvas.width = dim;
          canvas.height = dim;
          const ctx = canvas.getContext('2d');
          if (!ctx) {
            throw new Error('Canvas rendering unavailable.');
          }
          ctx.fillStyle = '#0F1D3A';
          ctx.fillRect(0, 0, dim, dim);
          ctx.imageSmoothingEnabled = true;
          ctx.imageSmoothingQuality = 'high';
          ctx.drawImage(img, sx, sy, minSide, minSide, 0, 0, dim, dim);
          return canvas.toDataURL(mime, quality);
        };

        try {
          const MAX_DATA_URL_CHARS = 148000;
          // Prefer WebP when supported by the browser for best quality-per-KB, else JPEG
          const probeWebp = renderSquare(320, 'image/webp', 0.84);
          const preferredMime: 'image/webp' | 'image/jpeg' = probeWebp.startsWith(
            'data:image/webp;base64,'
          )
            ? 'image/webp'
            : 'image/jpeg';

          let dim = 320;
          let quality = 0.84;
          let dataUrl =
            preferredMime === 'image/webp'
              ? probeWebp
              : renderSquare(dim, preferredMime, quality);

          while (dataUrl.length > MAX_DATA_URL_CHARS && quality > 0.42) {
            quality = Number((quality - 0.08).toFixed(2));
            dataUrl = renderSquare(dim, preferredMime, quality);
          }

          if (dataUrl.length > MAX_DATA_URL_CHARS) {
            dim = 224;
            quality = 0.72;
            dataUrl = renderSquare(dim, 'image/jpeg', quality);
            while (dataUrl.length > MAX_DATA_URL_CHARS && quality > 0.35) {
              quality = Number((quality - 0.1).toFixed(2));
              dataUrl = renderSquare(dim, 'image/jpeg', quality);
            }
          }

          if (dataUrl.length > 150000) {
            reject(
              new Error('Profile picture is still over 150KB after compression. Try another photo.')
            );
            return;
          }

          resolve(dataUrl);
        } catch (err) {
          reject(err instanceof Error ? err : new Error('Could not process profile picture.'));
        }
      };
      img.src = String(reader.result);
    };
    reader.readAsDataURL(file);
  });
}


