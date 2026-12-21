import type { DayEntry } from '../types';

const DB_NAME = 'clumsy-calendar';
const STORE = 'entries';
const NOTES_KEY = 'clumsy-calendar-month-notes';

export function loadMonthNotes(): Record<string, string> {
  try {
    const raw = localStorage.getItem(NOTES_KEY);
    return raw ? (JSON.parse(raw) as Record<string, string>) : {};
  } catch {
    return {};
  }
}

export function saveMonthNotes(notes: Record<string, string>): void {
  try {
    localStorage.setItem(NOTES_KEY, JSON.stringify(notes));
  } catch {
    /* ignore quota / private mode */
  }
}

function openDB(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open(DB_NAME, 1);
    req.onupgradeneeded = () => {
      req.result.createObjectStore(STORE, { keyPath: 'dateKey' });
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

export async function loadAllEntries(): Promise<DayEntry[]> {
  try {
    const db = await openDB();
    return await new Promise((resolve, reject) => {
      const req = db.transaction(STORE).objectStore(STORE).getAll();
      req.onsuccess = () => resolve(req.result as DayEntry[]);
      req.onerror = () => reject(req.error);
    });
  } catch {
    return [];
  }
}

export async function saveEntries(entries: DayEntry[]): Promise<void> {
  try {
    const db = await openDB();
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(STORE, 'readwrite');
      const store = tx.objectStore(STORE);
      entries.forEach((e) => store.put(e));
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
  } catch {
    /* storage unavailable (private mode) - keep running in memory */
  }
}

export function makeBackup(
  entries: Record<string, DayEntry>,
  monthNotes: Record<string, string> = {},
): string {
  return JSON.stringify({
    app: 'clumsy-calendar',
    version: 1,
    entries: Object.values(entries),
    monthNotes,
  });
}

export function parseBackup(text: string): { entries: DayEntry[]; monthNotes: Record<string, string> } {
  const data = JSON.parse(text);
  if (data?.app !== 'clumsy-calendar' || !Array.isArray(data.entries)) {
    throw new Error('不是拙纸日历的备份文件');
  }
  return {
    entries: data.entries as DayEntry[],
    monthNotes: data.monthNotes && typeof data.monthNotes === 'object' ? data.monthNotes : {},
  };
}
