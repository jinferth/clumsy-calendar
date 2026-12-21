import type { DayEntry, LunarDayInfo } from '../types';
import { parseDateKey } from '../utils/lunar';
import { HEYTEA_ART_LIST, HEYTEA_ART_MAP } from './heyteaArt';

interface Phrase {
  title: string;
  subs: string[];
  illu: string;
  note?: string;
  accentHex?: string;
}

const TERMS: Record<string, Phrase> = {
  立春: { title: '立春', subs: ['风有点软了', '万物慢慢醒来'], illu: 'art_char_tree', note: '冒新芽了', accentHex: '#9ab38f' },
  雨水: { title: '雨水', subs: ['细雨落下来', '出门记得带伞'], illu: 'art_umbrella', note: '滴答滴答', accentHex: '#8faec0' },
  惊蛰: { title: '惊蛰', subs: ['春雷轻轻响', '草木都醒了'], illu: 'art_char_tree', note: '长高一点', accentHex: '#9ab38f' },
  春分: { title: '春分', subs: ['昼夜一样长', '晒晒温和的光'], illu: 'art_cat_window', note: '刚刚好', accentHex: '#cbb389' },
  清明: { title: '清明', subs: ['细雨纷纷', '慢走不着急'], illu: 'art_umbrella', note: '雨中散步', accentHex: '#8faec0' },
  谷雨: { title: '谷雨', subs: ['新茶刚泡好', '留一点空闲'], illu: 'art_tea', note: '慢慢喝', accentHex: '#9eb892' },
  立夏: { title: '立夏', subs: ['树叶更绿了', '风里有点暖'], illu: 'art_tea', note: '加块冰', accentHex: '#9eb892' },
  小满: { title: '小满', subs: ['不用太满', '留白才舒服'], illu: 'art_char_cloud', note: '发会呆', accentHex: '#95b2c4' },
  芒种: { title: '芒种', subs: ['忙一点也行', '记得好好吃饭'], illu: 'art_noodles', note: '吃饱再忙', accentHex: '#b2c46d' },
  夏至: { title: '夏至', subs: ['白天最长', '切一角冰西瓜'], illu: 'art_watermelon', note: '冰冰凉', accentHex: '#cf8e86' },
  小暑: { title: '小暑', subs: ['风是热热的', '喝口冰绿茶'], illu: 'art_tea', note: '消消暑', accentHex: '#9eb892' },
  大暑: { title: '大暑', subs: ['西瓜在冰箱里', '今天适合偷懒'], illu: 'art_watermelon', note: '挖最甜那口', accentHex: '#cf8e86' },
  立秋: { title: '立秋', subs: ['早晚凉了点', '秋天正在路上'], illu: 'art_persimmon', note: '有秋风了', accentHex: '#cc8f73' },
  处暑: { title: '处暑', subs: ['暑气慢慢退了', '云高了一点'], illu: 'art_char_cloud', note: '看看云', accentHex: '#95b2c4' },
  白露: { title: '白露', subs: ['清晨微凉', '泡杯热茶暖暖'], illu: 'art_char_cup', note: '暖暖手', accentHex: '#c9b086' },
  秋分: { title: '秋分', subs: ['昼夜又一样长', '剥个橘子吃'], illu: 'art_tangerine', note: '清甜', accentHex: '#d4a46a' },
  寒露: { title: '寒露', subs: ['添件外套', '盘里放了两颗柿子'], illu: 'art_persimmon', note: '熟透了', accentHex: '#cc8f73' },
  霜降: { title: '霜降', subs: ['早上有霜', '把好柿留给自己'], illu: 'art_persimmon', note: '柿柿如意', accentHex: '#cc8f73' },
  立冬: { title: '立冬', subs: ['天冷下来了', '想吃点热乎的'], illu: 'art_dumplings', note: '热腾腾', accentHex: '#96afc0' },
  小雪: { title: '小雪', subs: ['还没下雪', '窗台有猫陪着'], illu: 'art_cat_window', note: '晒太阳', accentHex: '#cbb389' },
  大雪: { title: '大雪', subs: ['外面有点冷', '抱紧一杯热茶'], illu: 'art_char_cup', note: '暖洋洋', accentHex: '#c9b086' },
  冬至: { title: '冬至', subs: ['夜最长的一天', '吃盘热饺子'], illu: 'art_dumplings', note: '蘸点醋', accentHex: '#96afc0' },
  小寒: { title: '小寒', subs: ['手有点凉', '来碗热腾腾的面'], illu: 'art_noodles', note: '拌一拌，香！', accentHex: '#b2c46d' },
  大寒: { title: '大寒', subs: ['快过年了', '把这一年慢慢收好'], illu: 'art_char_orange', note: '滚呀滚', accentHex: '#d2a26b' },
};

export interface ResolvedContent {
  title: string;
  sub1: string;
  sub2: string;
  illu: string;
  note: string;
  accentHex: string;
}

/**
 * Cycles cleanly across all 400 shipped HEYTEA fine-line watercolor artworks
 * using coprime step 137 (gcd(137, 400) === 1), interleaving characters & objects
 * so 400 consecutive days never repeat.
 */
export function defaultContent(info: LunarDayInfo): Phrase {
  if (info.solarTerm && TERMS[info.solarTerm]) return TERMS[info.solarTerm];
  const dayNum = Math.floor(parseDateKey(info.dateKey).getTime() / 86400000);
  const idx = (((dayNum * 137) % HEYTEA_ART_LIST.length) + HEYTEA_ART_LIST.length) % HEYTEA_ART_LIST.length;
  const art = HEYTEA_ART_LIST[idx];
  return {
    title: info.festival ? info.festival.slice(0, 4) : art.title,
    subs: [art.sub1, art.sub2],
    illu: art.id,
    note: art.note,
    accentHex: art.accentHex,
  };
}

export function resolveContent(info: LunarDayInfo, entry?: DayEntry): ResolvedContent {
  const d = defaultContent(info);
  const chosenId = entry?.illustrationId ?? d.illu;
  const artMeta = HEYTEA_ART_MAP[chosenId];
  const switchedArt = Boolean(entry?.illustrationId && entry.illustrationId !== d.illu && artMeta);
  return {
    title: entry?.title ?? (switchedArt ? artMeta!.title : d.title),
    sub1: entry?.subtitle1 ?? (switchedArt ? artMeta!.sub1 : d.subs[0] ?? ''),
    sub2: entry?.subtitle2 ?? (switchedArt ? artMeta!.sub2 : d.subs[1] ?? ''),
    illu: chosenId,
    note: artMeta?.note ?? d.note ?? '',
    accentHex: artMeta?.accentHex ?? d.accentHex ?? '#b2c46d',
  };
}

export function hasRecord(e?: DayEntry): boolean {
  if (!e) return false;
  return !!(
    e.title !== undefined ||
    e.subtitle1 !== undefined ||
    e.subtitle2 !== undefined ||
    e.illustrationId ||
    e.diary?.trim() ||
    (e.todos && e.todos.length > 0) ||
    e.moodDabs.length ||
    e.doodleStrokes.length ||
    e.customPosterDataUrl
  );
}
