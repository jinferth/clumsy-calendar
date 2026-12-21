import { Capacitor } from '@capacitor/core';
import { Filesystem, Directory } from '@capacitor/filesystem';
import { Share } from '@capacitor/share';
import { Haptics, ImpactStyle } from '@capacitor/haptics';
import type { DayEntry, ExportAspect, LunarDayInfo } from '../types';
import type { ResolvedContent } from '../content/phrases';
import { HEYTEA_ART_MAP } from '../content/heyteaArt';
import { REWARD_STAMP_MAP, renderStampSvgPaths } from '../content/rewards';
import { buildIllustration, blobPath } from './shapes';
import { hashString, seededRandom } from './lunar';
import { EXPORT_SIZES, FONT, INK, INK_SOFT, charParams } from './layout';

export const BASE_STROKE = 0.0062;

export function dateLine(info: LunarDayInfo): string {
  return `${info.year}.${info.month}.${info.day}  ${info.weekdayShort}`;
}
export function infoLine(info: LunarDayInfo): string {
  return [info.lunarFullText, info.solarTerm, info.festival].filter(Boolean).join(' · ');
}

function drawPaperTexture(ctx: CanvasRenderingContext2D, W: number, H: number) {
  ctx.fillStyle = '#fcfcfa';
  ctx.fillRect(0, 0, W, H);
  const r = seededRandom(20261212);
  const n = Math.round((W * H) / 950);
  for (let i = 0; i < n; i++) {
    const x = r() * W;
    const y = r() * H;
    if (r() > 0.6) {
      const a = r() * Math.PI;
      const l = 6 + r() * 14;
      ctx.strokeStyle = `rgba(130,124,112,${0.018 + r() * 0.035})`;
      ctx.lineWidth = 0.6;
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.lineTo(x + Math.cos(a) * l, y + Math.sin(a) * l);
      ctx.stroke();
    } else {
      ctx.fillStyle = `rgba(120,114,104,${0.025 + r() * 0.04})`;
      ctx.fillRect(x, y, 1.2, 1.2);
    }
  }
}

function loadImage(src: string): Promise<HTMLImageElement> {
  return new Promise((res, rej) => {
    const i = new Image();
    i.onload = () => res(i);
    i.onerror = rej;
    i.src = src;
  });
}

function drawVerticalBoldTitle(
  ctx: CanvasRenderingContext2D,
  title: string,
  cx: number,
  topY: number,
  size: number,
  seed: number,
) {
  const chars = [...title];
  const step = size * 1.3;
  chars.forEach((ch, i) => {
    const p = charParams(seed + 19, i);
    const sc = 0.94 + ((p.scale - 0.88) / 0.26) * 0.1;
    ctx.save();
    ctx.translate(cx + (p.dx - 0.02) * size * 0.3, topY + i * step + size / 2);
    ctx.rotate((p.rot * 0.55 * Math.PI) / 180);
    ctx.scale(sc, sc);
    ctx.font = `700 ${size}px ${FONT}`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    // Draw subtle outer stroke BEFORE fillText so internal strokes never clump
    ctx.strokeStyle = '#1c1b19';
    ctx.lineWidth = (0.012 + p.stroke * 0.012) * size;
    ctx.lineJoin = 'round';
    ctx.strokeText(ch, 0, 0);
    ctx.fillStyle = '#1c1b19';
    ctx.fillText(ch, 0, 0);
    ctx.restore();
  });
}

function drawDelicateLine(
  ctx: CanvasRenderingContext2D,
  text: string,
  x: number,
  y: number,
  size: number,
  seed: number,
  color: string,
  align: 'left' | 'right' = 'left',
) {
  const chars = [...text];
  ctx.font = `400 ${size}px ${FONT}`;
  const params = chars.map((_, i) => charParams(seed, i));
  const widths = chars.map((ch, i) => ctx.measureText(ch).width + params[i].dx * 0.7 * size);
  const total = widths.reduce((a, b) => a + b, 0);
  let cx = align === 'right' ? x - total : x;
  chars.forEach((ch, i) => {
    const p = params[i];
    const w = widths[i] - p.dx * 0.7 * size;
    ctx.save();
    ctx.translate(cx + w / 2, y + size / 2 + p.dy * 0.7 * size);
    ctx.rotate((p.rot * 0.65 * Math.PI) / 180);
    ctx.font = `400 ${size}px ${FONT}`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = color;
    ctx.fillText(ch, 0, 0);
    ctx.restore();
    cx += widths[i];
  });
}

export interface PosterOptions {
  shareMode?: boolean;
}

function drawShareColophon(ctx: CanvasRenderingContext2D, W: number, H: number) {
  const marginX = Math.round(W * 0.072);
  const marginY = Math.round(H * 0.042);
  const baseSz = Math.round(Math.min(W, H) * 0.026);
  const sealSz = Math.round(baseSz * 1.32);
  const sealX = W - marginX - sealSz;
  const sealY = H - marginY - sealSz;

  ctx.save();
  // Subtle divider line above colophon
  ctx.strokeStyle = 'rgba(40, 36, 30, 0.09)';
  ctx.lineWidth = 1.2;
  ctx.beginPath();
  ctx.moveTo(marginX, sealY - Math.round(baseSz * 0.85));
  ctx.lineTo(W - marginX, sealY - Math.round(baseSz * 0.85));
  ctx.stroke();

  // Tiny hand-carved vermilion square seal "拙"
  ctx.strokeStyle = 'rgba(182, 66, 52, 0.72)';
  ctx.lineWidth = 1.6;
  ctx.strokeRect(sealX, sealY, sealSz, sealSz);
  ctx.fillStyle = 'rgba(182, 66, 52, 0.78)';
  ctx.font = `700 ${Math.round(sealSz * 0.62)}px ${FONT}`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('拙', sealX + sealSz / 2, sealY + sealSz / 2 + 1);

  // Restrained literary brand signature to the left of seal
  ctx.fillStyle = 'rgba(44, 42, 39, 0.68)';
  ctx.font = `700 ${Math.round(baseSz * 0.96)}px ${FONT}`;
  ctx.textAlign = 'right';
  ctx.textBaseline = 'middle';
  ctx.fillText('拙纸日历', sealX - Math.round(baseSz * 0.48), sealY + sealSz * 0.5);
  ctx.restore();
}

export async function renderPoster(
  canvas: HTMLCanvasElement,
  aspect: ExportAspect,
  info: LunarDayInfo,
  content: ResolvedContent,
  entry: DayEntry | undefined,
  options?: PosterOptions,
): Promise<void> {
  const [W, H] = EXPORT_SIZES[aspect];
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext('2d')!;
  const footerText = `${info.month}月${info.day}日 · ${infoLine(info)}`;
  const sample = [content.title, content.sub1, content.sub2, content.note, footerText].join('');
  try {
    await Promise.all([
      document.fonts.load(`400 40px "LXGW WenKai"`, sample),
      document.fonts.load(`700 40px "LXGW WenKai"`, sample),
    ]);
  } catch {
    /* fallback */
  }

  drawPaperTexture(ctx, W, H);

  if (entry?.showCustomPoster && entry.customPosterDataUrl) {
    const img = await loadImage(entry.customPosterDataUrl);
    const k = Math.min(W / img.width, H / img.height);
    const w = img.width * k;
    const h = img.height * k;
    ctx.drawImage(img, (W - w) / 2, (H - h) / 2, w, h);
    return;
  }

  const seed = hashString(info.dateKey);
  const charsLen = [...content.title].length;

  // Mood dabs
  entry?.moodDabs.forEach((d) => {
    ctx.save();
    ctx.translate(d.x * W, d.y * H);
    const s = (d.radius / 420) * Math.min(W, H);
    ctx.scale(s / 10, s / 10);
    ctx.fillStyle = d.color;
    ctx.fill(new Path2D(blobPath(0, 0, 10, d.seed)));
    ctx.restore();
  });

  // Aspect-specific HEYTEA composition coordinates
  const isWide = aspect === '16:9';
  const isTall = aspect === '9:16';

  const titleSize = isWide
    ? H * (charsLen <= 3 ? 0.18 : charsLen === 4 ? 0.145 : 0.115)
    : W * (charsLen <= 2 ? 0.21 : charsLen === 3 ? 0.18 : charsLen === 4 ? 0.142 : charsLen === 5 ? 0.115 : 0.098);
  const titleX = isWide ? W * 0.78 : W * 0.75;
  const titleY = isTall ? H * 0.22 : isWide ? H * 0.12 : H * 0.08;

  const subSize = isWide ? H * 0.036 : W * 0.04;
  const subX = isWide ? W * 0.1 : W * 0.085;
  const subY = isTall ? H * 0.27 : isWide ? H * 0.22 : H * 0.22;

  const artSize = isWide ? H * 0.56 : W * 0.5;
  const artX = isWide ? W * 0.36 : W * 0.06;
  const artY = isTall ? H * 0.52 : isWide ? H * 0.3 : H * 0.52;

  // 1. Giant vertical title
  drawVerticalBoldTitle(ctx, content.title, titleX, titleY, titleSize, seed);

  // 2. Delicate supporting phrases + casual low-saturation marker dash
  if (content.sub1) drawDelicateLine(ctx, content.sub1, subX, subY, subSize, seed + 3, '#2c2a27');
  if (content.sub2) drawDelicateLine(ctx, content.sub2, subX, subY + subSize * 1.55, subSize, seed + 7, '#2c2a27');

  ctx.save();
  ctx.strokeStyle = content.accentHex;
  ctx.lineWidth = Math.max(5, subSize * 0.16);
  ctx.lineCap = 'round';
  ctx.globalAlpha = 0.88;
  const dashY = subY + subSize * (content.sub2 ? 3.25 : 1.75);
  ctx.beginPath();
  ctx.moveTo(subX + 2, dashY);
  ctx.quadraticCurveTo(subX + subSize * 1.3, dashY - 3, subX + subSize * 2.5, dashY - 1);
  ctx.stroke();
  ctx.restore();

  // 3. Watercolor illustration (multiply blend so pure white vanishes into paper texture)
  const heyteaArt = HEYTEA_ART_MAP[content.illu];
  if (heyteaArt) {
    try {
      const img = await loadImage(heyteaArt.src);
      ctx.save();
      ctx.globalCompositeOperation = 'multiply';
      ctx.drawImage(img, artX, artY, artSize, artSize);
      ctx.restore();
    } catch {
      /* ignore */
    }
  } else {
    const illu = buildIllustration(content.illu, seed);
    ctx.save();
    ctx.translate(artX + artSize * 0.12, artY + artSize * 0.12);
    const k = (artSize * 0.76) / 100;
    ctx.scale(k, k);
    illu.blobs.forEach((b) => {
      ctx.fillStyle = b.color;
      ctx.fill(new Path2D(b.d));
    });
    ctx.strokeStyle = INK;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    illu.strokes.forEach((s) => {
      ctx.lineWidth = s.w;
      ctx.stroke(new Path2D(s.d));
    });
    ctx.restore();
  }

  // Micro-callout caption beside illustration
  if (content.note) {
    const noteSize = subSize * 0.85;
    drawDelicateLine(ctx, content.note, artX + artSize * 0.56, artY - noteSize * 0.6, noteSize, seed + 29, '#2c2a27');
  }

  // 4. Footer tiny date + lunar + hand-drawn dot
  const footSize = isWide ? H * 0.025 : W * 0.028;
  const footY = options?.shareMode ? H - Math.round(H * 0.042) - Math.round(footSize * 1.15) : H - footSize * 2.3;
  if (options?.shareMode) {
    // Align date footer left to balance the bottom-right seal colophon
    drawDelicateLine(ctx, footerText, W * 0.072, footY, footSize, seed + 5, INK_SOFT, 'left');
  } else {
    drawDelicateLine(ctx, footerText, W * 0.9 - footSize * 1.1, footY, footSize, seed + 5, INK_SOFT, 'right');
    ctx.save();
    ctx.fillStyle = content.accentHex;
    ctx.beginPath();
    ctx.arc(W * 0.9 - footSize * 0.3, footY + footSize * 0.55, footSize * 0.34, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  // Placed handmade reward stamps
  entry?.placedStamps?.forEach((st) => {
    const def = REWARD_STAMP_MAP[st.stampId];
    if (!def) return;
    const { frame, motif, accent } = renderStampSvgPaths(st.stampId);
    const sz = Math.min(W, H) * 0.16;
    ctx.save();
    ctx.translate(st.x * W, st.y * H);
    ctx.rotate((st.rot * Math.PI) / 180);
    ctx.translate(-sz / 2, -sz / 2);
    ctx.scale(sz / 100, sz / 100);
    ctx.globalAlpha = 0.88;
    ctx.strokeStyle = def.color;
    ctx.lineWidth = 2.8;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.stroke(new Path2D(frame));
    if (accent) {
      ctx.strokeStyle = def.secondaryColor ?? def.color;
      ctx.lineWidth = 1.4;
      ctx.stroke(new Path2D(accent));
    }
    ctx.strokeStyle = def.color;
    ctx.lineWidth = 2.2;
    motif.forEach((d) => ctx.stroke(new Path2D(d)));
    ctx.fillStyle = def.color;
    ctx.font = `700 ${def.text.length >= 4 ? 13.5 : 15.5}px ${FONT}`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(def.text, 50, 73);
    ctx.restore();
  });

  // Doodles
  entry?.doodleStrokes.forEach((s) => {
    ctx.strokeStyle = s.color;
    ctx.lineCap = 'round';
    for (let i = 1; i < s.points.length; i++) {
      const a = s.points[i - 1];
      const b = s.points[i];
      ctx.lineWidth = BASE_STROKE * Math.min(W, H) * b.w;
      ctx.beginPath();
      ctx.moveTo(a.x * W, a.y * H);
      ctx.lineTo(b.x * W, b.y * H);
      ctx.stroke();
    }
  });

  if (options?.shareMode) {
    drawShareColophon(ctx, W, H);
  }
}

export function buzz() {
  if (Capacitor.isNativePlatform()) {
    Haptics.impact({ style: ImpactStyle.Medium }).catch(() => {});
  } else if (navigator.vibrate) {
    navigator.vibrate(12);
  }
}

export async function savePng(canvas: HTMLCanvasElement, name: string): Promise<string> {
  if (Capacitor.isNativePlatform()) {
    const data = canvas.toDataURL('image/png').split(',')[1];
    const file = await Filesystem.writeFile({ path: `${name}.png`, data, directory: Directory.Cache });
    await Share.share({ title: name, url: file.uri });
    return '已打开系统分享，可保存到相册';
  }
  const blob: Blob = await new Promise((res) => canvas.toBlob((b) => res(b!), 'image/png'));
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = `${name}.png`;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 2000);
  return '已保存图片';
}

export function downloadText(text: string, name: string) {
  const a = document.createElement('a');
  a.href = URL.createObjectURL(new Blob([text], { type: 'application/json' }));
  a.download = name;
  a.click();
}
