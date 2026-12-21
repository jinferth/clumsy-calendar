import { Solar } from 'lunar-javascript';
import type { LunarDayInfo } from '../types';

const WEEKDAYS_SHORT = ['日', '一', '二', '三', '四', '五', '六'];
const WEEKDAYS_FULL = ['星期日', '星期一', '星期二', '星期三', '星期四', '星期五', '星期六'];

export function formatDateKey(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function parseDateKey(dateKey: string): Date {
  const [y, m, d] = dateKey.split('-').map(Number);
  return new Date(y, (m || 1) - 1, d || 1);
}

export function addDays(dateKey: string, delta: number): string {
  const dt = parseDateKey(dateKey);
  dt.setDate(dt.getDate() + delta);
  return formatDateKey(dt);
}

export function getTodayKey(): string {
  return formatDateKey(new Date());
}

export function getLunarDayInfo(dateKey: string): LunarDayInfo {
  const dt = parseDateKey(dateKey);
  const year = dt.getFullYear();
  const month = dt.getMonth() + 1;
  const day = dt.getDate();
  const dow = dt.getDay();

  const solar = Solar.fromYmd(year, month, day);
  const lunar = solar.getLunar();
  const jieQi = lunar.getJieQi(); // exact 24 solar term name if today is one, else ''
  const lunarFestivals = lunar.getFestivals();
  const solarFestivals = solar.getFestivals();
  const festival = lunarFestivals[0] || solarFestivals[0] || null;

  const lunarMonthText = `${lunar.getMonthInChinese()}月`;
  const lunarDayText = lunar.getDayInChinese();
  const lunarDayNum = Number(lunar.getDay()) || 15;
  const lunarFullText = `${lunarMonthText}${lunarDayText}`;

  let season: 'spring' | 'summer' | 'autumn' | 'winter' = 'winter';
  if (month >= 3 && month <= 5) season = 'spring';
  else if (month >= 6 && month <= 8) season = 'summer';
  else if (month >= 9 && month <= 11) season = 'autumn';

  return {
    dateKey,
    year,
    month,
    day,
    weekdayShort: `周${WEEKDAYS_SHORT[dow]}`,
    weekdayFull: WEEKDAYS_FULL[dow],
    lunarMonthText,
    lunarDayText,
    lunarDayNum,
    lunarFullText,
    solarTerm: jieQi || null,
    festival,
    season,
  };
}

/** Deterministic string hash for repeatable per-date defaults & micro-jitter */
export function hashString(input: string): number {
  let h = 2166136261;
  for (let i = 0; i < input.length; i++) {
    h ^= input.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

export function seededRandom(seed: number): () => number {
  let s = seed >>> 0;
  return () => {
    s = (s + 0x6d2b79f5) | 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
