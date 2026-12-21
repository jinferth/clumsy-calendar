export type AccentColorKey = 'blue' | 'green' | 'red' | 'ochre' | 'yellow';

export interface AccentColorDef {
  key: AccentColorKey;
  label: string;
  hex: string;
  softHex: string;
}

export const ACCENT_COLORS: AccentColorDef[] = [
  { key: 'blue', label: '淡蓝', hex: '#8FAEC0', softHex: 'rgba(143, 174, 192, 0.34)' },
  { key: 'green', label: '浅绿', hex: '#9AB396', softHex: 'rgba(154, 179, 150, 0.36)' },
  { key: 'red', label: '灰红', hex: '#C28E86', softHex: 'rgba(194, 142, 134, 0.34)' },
  { key: 'ochre', label: '浅赭', hex: '#C2AA82', softHex: 'rgba(194, 170, 130, 0.36)' },
  { key: 'yellow', label: '淡黄', hex: '#D6C88B', softHex: 'rgba(214, 200, 139, 0.38)' },
];

export interface MoodDab {
  id: string;
  x: number; // 0..1 relative to paper width
  y: number; // 0..1 relative to paper height
  color: string;
  radius: number; // px in base 420x560 coordinate space
  seed: number;
}

export interface DoodlePoint {
  x: number; // 0..1 relative to paper width
  y: number; // 0..1 relative to paper height
  w: number; // stroke width factor (uncertain writing pressure)
}

export interface DoodleStroke {
  id: string;
  color: string;
  points: DoodlePoint[];
}

export interface TodoItem {
  id: string;
  text: string;
  done: boolean;
}

export interface PlacedStamp {
  id: string;
  stampId: string;
  x: number; // 0..1 relative to paper width
  y: number; // 0..1 relative to paper height
  rot: number; // degrees
}

export interface DayEntry {
  dateKey: string; // YYYY-MM-DD
  title?: string;
  subtitle1?: string;
  subtitle2?: string;
  illustrationId?: string;
  moodDabs: MoodDab[];
  doodleStrokes: DoodleStroke[];
  placedStamps?: PlacedStamp[];
  diary?: string;
  todos?: TodoItem[];
  customPosterDataUrl?: string;
  showCustomPoster?: boolean;
  tornAt?: number; // timestamp when torn off into pile
  shreddedAt?: number; // timestamp when shredded in desktop shredder
  updatedAt: number;
}

export type ExportAspect = '3:4' | '9:16' | '16:9';

export interface LunarDayInfo {
  dateKey: string;
  year: number;
  month: number;
  day: number;
  weekdayShort: string;
  weekdayFull: string;
  lunarMonthText: string;
  lunarDayText: string;
  lunarDayNum: number; // 1..30 for exact moon phase
  lunarFullText: string;
  solarTerm: string | null;
  festival: string | null;
  season: 'spring' | 'summer' | 'autumn' | 'winter';
}
