import type { ExportAspect } from '../types';
import { seededRandom } from './lunar';

export interface TextSlot {
  x: number; // fraction of width
  y: number; // fraction of height (top of text)
  size: number; // fraction of width
  align?: 'left' | 'right';
}

export interface Layout {
  ratio: number; // height / width
  date: TextSlot;
  title: TextSlot;
  sub1: TextSlot;
  sub2: TextSlot;
  info: TextSlot;
  illu: { x: number; y: number; size: number };
}

export const LAYOUTS: Record<ExportAspect, Layout> = {
  '3:4': {
    ratio: 4 / 3,
    date: { x: 0.09, y: 0.065, size: 0.036 },
    title: { x: 0.32, y: 0.2, size: 0.15 },
    sub1: { x: 0.4, y: 0.5, size: 0.045 },
    sub2: { x: 0.32, y: 0.555, size: 0.04 },
    info: { x: 0.91, y: 0.925, size: 0.028, align: 'right' },
    illu: { x: 0.06, y: 0.6, size: 0.42 },
  },
  '9:16': {
    ratio: 16 / 9,
    date: { x: 0.1, y: 0.9, size: 0.04 },
    title: { x: 0.3, y: 0.24, size: 0.16 },
    sub1: { x: 0.38, y: 0.47, size: 0.05 },
    sub2: { x: 0.3, y: 0.505, size: 0.044 },
    info: { x: 0.9, y: 0.94, size: 0.03, align: 'right' },
    illu: { x: 0.1, y: 0.58, size: 0.5 },
  },
  '16:9': {
    ratio: 9 / 16,
    date: { x: 0.07, y: 0.07, size: 0.02 },
    title: { x: 0.46, y: 0.17, size: 0.09 },
    sub1: { x: 0.5, y: 0.5, size: 0.03 },
    sub2: { x: 0.46, y: 0.6, size: 0.027 },
    info: { x: 0.93, y: 0.9, size: 0.017, align: 'right' },
    illu: { x: 0.08, y: 0.16, size: 0.3 },
  },
};

export const EXPORT_SIZES: Record<ExportAspect, [number, number]> = {
  '3:4': [1536, 2048],
  '9:16': [1080, 1920],
  '16:9': [1920, 1080],
};

export function titleLines(t: string): string[] {
  const c = [...t];
  if (c.length <= 4) return [t];
  const k = Math.ceil(c.length / 2);
  return [c.slice(0, k).join(''), c.slice(k).join('')];
}

export interface CharParams {
  dx: number; // extra spacing (em)
  dy: number; // vertical wobble (em)
  rot: number; // degrees
  scale: number;
  stroke: number; // 0..1 → extra stroke thickness
  heavy: boolean;
}

/** Deterministic "uncertain pressure" per character. */
export function charParams(seed: number, i: number): CharParams {
  const r = seededRandom(seed * 31 + i * 7919 + 13);
  return {
    dx: (r() - 0.4) * 0.12,
    dy: (r() - 0.5) * 0.14,
    rot: (r() - 0.5) * 7,
    scale: 0.88 + r() * 0.26,
    stroke: r() > 0.5 ? r() : r() * 0.2,
    heavy: r() > 0.62,
  };
}

export const INK = '#2a2927';
export const INK_SOFT = '#6f6d68';
export const FONT = '"LXGW WenKai", "KaiTi", "STKaiti", "Kaiti SC", serif';
