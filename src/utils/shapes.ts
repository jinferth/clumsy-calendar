import { seededRandom } from './lunar';
import { ACCENT_COLORS } from '../types';
import { ILLUS, ILLUSTRATION_IDS, type Pt } from '../content/illustrations';

const f = (n: number) => n.toFixed(2);

/** Slightly unstable hand-drawn line through points (smoothed with quadratic curves). */
export function wobblePath(pts: Pt[], seed: number, amp = 1.1): string {
  const r = seededRandom(seed);
  const q = pts.map(([x, y]) => [x + (r() - 0.5) * 2 * amp, y + (r() - 0.5) * 2 * amp] as Pt);
  if (q.length < 2) return '';
  let d = `M${f(q[0][0])} ${f(q[0][1])}`;
  for (let i = 1; i < q.length - 1; i++) {
    const mx = (q[i][0] + q[i + 1][0]) / 2;
    const my = (q[i][1] + q[i + 1][1]) / 2;
    d += ` Q${f(q[i][0])} ${f(q[i][1])} ${f(mx)} ${f(my)}`;
  }
  const l = q[q.length - 1];
  d += ` L${f(l[0])} ${f(l[1])}`;
  return d;
}

/** Irregular closed blob, like an accidental trace of color. */
export function blobPath(cx: number, cy: number, radius: number, seed: number): string {
  const r = seededRandom(seed);
  const n = 9;
  const pts: Pt[] = [];
  for (let i = 0; i < n; i++) {
    const a = (i / n) * Math.PI * 2 + r() * 0.3;
    const rr = radius * (0.74 + r() * 0.42);
    pts.push([cx + Math.cos(a) * rr, cy + Math.sin(a) * rr]);
  }
  const mid = (a: Pt, b: Pt): Pt => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
  const m0 = mid(pts[n - 1], pts[0]);
  let d = `M${f(m0[0])} ${f(m0[1])}`;
  for (let i = 0; i < n; i++) {
    const m = mid(pts[i], pts[(i + 1) % n]);
    d += ` Q${f(pts[i][0])} ${f(pts[i][1])} ${f(m[0])} ${f(m[1])}`;
  }
  return d + ' Z';
}

export interface BuiltIllustration {
  strokes: { d: string; w: number }[];
  blobs: { d: string; color: string }[];
}

export function buildIllustration(id: string, seed: number): BuiltIllustration {
  const def = ILLUS[id] ?? ILLUS.flower;
  const r = seededRandom(seed ^ 0x9e3779b9);
  const color = ACCENT_COLORS.find((c) => c.key === def.accent)!.softHex;
  return {
    strokes: def.strokes.map((pts, i) => ({
      d: wobblePath(pts, seed + i * 131, 1.1),
      w: 1.0 + r() * 2.4, // obvious pressure variation between strokes
    })),
    blobs: def.blobs.map(([cx, cy, rad], i) => ({
      d: blobPath(cx + (r() - 0.5) * 5, cy + (r() - 0.5) * 5, rad, seed + 977 + i),
      color,
    })),
  };
}

export { ILLUS, ILLUSTRATION_IDS };
