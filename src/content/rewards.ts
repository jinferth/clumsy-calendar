import type { DayEntry } from '../types';

export interface RewardStampDef {
  id: string;
  name: string;
  text: string;
  unlockAt: number; // torn pages needed
  color: string;
  secondaryColor?: string;
  desc: string;
}

export const SHREDDER_UNLOCK_AT = 3;

export const REWARD_STAMPS: RewardStampDef[] = [
  {
    id: 'stamp_slow',
    name: '慢一点',
    text: '慢一点',
    unlockAt: 1,
    color: '#b65245',
    desc: '撕下第 1 张日历解锁 · 喜茶风手绘蜗牛闲章',
  },
  {
    id: 'stamp_moyu',
    name: '摸鱼许可',
    text: '摸鱼许可',
    unlockAt: 7,
    color: '#5b7b59',
    desc: '撕满 7 张解锁 · 发呆小人认证摸鱼章',
  },
  {
    id: 'stamp_lucky',
    name: '今日大吉',
    text: '今日大吉',
    unlockAt: 15,
    color: '#b87d46',
    desc: '撕满 15 张解锁 · 好运大橘手刻章',
  },
  {
    id: 'stamp_tea',
    name: '茶神附体',
    text: '茶神附体',
    unlockAt: 30,
    color: '#4e6f87',
    desc: '撕满 30 张解锁 · 满杯灵感茶印',
  },
  {
    id: 'stamp_idle',
    name: '百日闲人',
    text: '百日闲人',
    unlockAt: 100,
    color: '#3f3d39',
    desc: '撕满 100 张解锁 · 树下看云雅印',
  },
  {
    id: 'stamp_year',
    name: '岁岁平安',
    text: '岁岁平安',
    unlockAt: 365,
    color: '#b65245',
    secondaryColor: '#c99c4a',
    desc: '撕满 365 张解锁 · 双色套印年度收官大印',
  },
];

export const REWARD_STAMP_MAP: Record<string, RewardStampDef> = Object.fromEntries(
  REWARD_STAMPS.map((s) => [s.id, s]),
);

export function getTotalTornCount(entries: Record<string, DayEntry>): number {
  return Object.values(entries).filter((e) => Boolean(e.tornAt || e.shreddedAt)).length;
}

export function getNewlyUnlockedMilestone(prevCount: number, nextCount: number): string | null {
  if (nextCount <= prevCount) return null;
  if (prevCount < SHREDDER_UNLOCK_AT && nextCount >= SHREDDER_UNLOCK_AT) {
    return '解锁隐藏彩蛋：复古桌面碎纸机！';
  }
  const stamp = REWARD_STAMPS.find((s) => prevCount < s.unlockAt && nextCount >= s.unlockAt);
  if (stamp) {
    return `解锁喜茶手绘印章「${stamp.name}」！`;
  }
  return null;
}

/**
 * Pure SVG markup generator for each hand-carved HEYTEA rubber stamp (100x100 viewBox).
 * Used cleanly in DOM (Paper / RewardsSheet) and Canvas export.
 */
export function renderStampSvgPaths(stampId: string): {
  frame: string;
  motif: string[];
  accent?: string;
} {
  switch (stampId) {
    case 'stamp_slow':
      return {
        frame: 'M14 18 Q50 12 86 17 Q91 50 85 84 Q50 89 15 83 Q10 50 14 18 Z',
        motif: [
          'M28 52 Q42 54 68 52',
          'M46 50 C38 46 38 34 48 34 C56 34 58 44 50 47 C45 48 44 42 48 41',
          'M66 50 L72 42',
          'M62 50 L66 42',
        ],
      };
    case 'stamp_moyu':
      return {
        frame: 'M50 10 C74 11 90 28 89 51 C88 75 72 90 49 89 C25 88 10 73 11 49 C12 25 27 10 50 10 Z',
        motif: [
          'M38 34 C38 26 52 26 52 34 C52 42 38 42 38 34 Z',
          'M43 33 L43.5 33',
          'M48 33 L48.5 33',
          'M36 52 Q45 44 54 52',
          'M62 42 Q70 36 74 42 Q70 48 62 42 Z',
        ],
      };
    case 'stamp_lucky':
      return {
        frame: 'M16 14 L84 16 L86 84 L14 85 Z',
        motif: [
          'M50 28 C36 28 30 38 32 48 C34 56 42 58 50 58 C58 58 66 56 68 48 C70 38 64 28 50 28 Z',
          'M50 28 L52 21',
          'M52 24 Q62 20 64 26 Q56 28 52 24 Z',
        ],
      };
    case 'stamp_tea':
      return {
        frame: 'M18 14 Q50 10 82 15 Q88 50 82 86 Q50 90 18 85 Q12 50 18 14 Z',
        motif: [
          'M32 38 L34 54 Q50 58 64 54 L66 38 Z',
          'M66 42 Q74 42 74 48 Q74 53 65 52',
          'M44 30 Q46 25 43 21',
          'M54 30 Q56 25 53 20',
        ],
      };
    case 'stamp_idle':
      return {
        frame: 'M14 20 Q50 14 86 20 L84 82 Q50 86 16 82 Z',
        motif: [
          'M30 48 Q34 38 46 40 Q52 30 64 36 Q74 38 72 48 Z',
          'M42 56 L58 56',
        ],
      };
    case 'stamp_year':
    default:
      return {
        frame: 'M50 9 C76 9 91 25 91 50 C91 76 75 91 50 91 C24 91 9 75 9 50 C9 24 25 9 50 9 Z',
        motif: [
          'M32 44 L50 24 L68 44',
          'M36 44 L36 58 L64 58 L64 44',
          'M46 58 L46 48 L54 48 L54 58',
        ],
        accent: 'M50 16 C70 16 84 30 84 50 C84 70 70 84 50 84 C30 84 16 70 16 50 C16 30 30 16 50 16 Z',
      };
  }
}
