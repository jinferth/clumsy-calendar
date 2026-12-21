import type { DayEntry } from '../types';
import { formatDateKey, getLunarDayInfo, hashString, seededRandom } from './lunar';
import { resolveContent } from '../content/phrases';
import { buildIllustration, wobblePath } from './shapes';
import { HEYTEA_ART_MAP } from '../content/heyteaArt';
import { FONT, INK, INK_SOFT } from './layout';
import { DEFAULT_MONTH_NOTES, MONTH_NAMES } from '../content/months';
import { savePng } from './poster';

const WEEKDAYS = ['日', '一', '二', '三', '四', '五', '六'];

function loadImg(src: string): Promise<HTMLImageElement> {
  return new Promise((res, rej) => {
    const img = new Image();
    img.onload = () => res(img);
    img.onerror = rej;
    img.src = src;
  });
}

function drawPaper(ctx: CanvasRenderingContext2D, W: number, H: number) {
  ctx.fillStyle = '#fdfdfb';
  ctx.fillRect(0, 0, W, H);
  const r = seededRandom(20261212);
  const n = Math.round((W * H) / 1400);
  for (let i = 0; i < n; i++) {
    const x = r() * W;
    const y = r() * H;
    if (r() > 0.6) {
      const a = r() * Math.PI;
      const l = 6 + r() * 14;
      ctx.strokeStyle = `rgba(130,124,112,${0.02 + r() * 0.035})`;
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

export async function exportMonthBoardPng(
  year: number,
  monthIndex: number,
  entries: Record<string, DayEntry>,
  note?: string,
): Promise<string> {
  const W = 2400;
  const H = 1680;
  const canvas = document.createElement('canvas');
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext('2d')!;

  const monthTitle = MONTH_NAMES[monthIndex];
  const monthNote = note ?? DEFAULT_MONTH_NOTES[monthIndex];

  try {
    await Promise.all([
      document.fonts.load(`400 40px "LXGW WenKai"`, `${monthTitle}${monthNote}日一二三四五六`),
      document.fonts.load(`700 40px "LXGW WenKai"`, monthTitle),
    ]);
  } catch {
    /* fallback */
  }

  drawPaper(ctx, W, H);

  // Header
  ctx.fillStyle = INK;
  ctx.font = `700 88px ${FONT}`;
  ctx.textAlign = 'left';
  ctx.textBaseline = 'top';
  ctx.fillText(monthTitle, 110, 72);

  ctx.fillStyle = INK_SOFT;
  ctx.font = `400 32px ${FONT}`;
  ctx.fillText(monthNote, 118 + monthTitle.length * 92 + 24, 116);

  ctx.textAlign = 'right';
  ctx.font = `400 34px ${FONT}`;
  ctx.fillText(`${year}`, W - 110, 108);

  // Grid geometry
  const left = 100;
  const top = 236;
  const gridW = W - 200;
  const gridH = H - 310;
  const firstDow = new Date(year, monthIndex, 1).getDay();
  const daysInMonth = new Date(year, monthIndex + 1, 0).getDate();
  const rows = Math.ceil((firstDow + daysInMonth) / 7);
  const colW = gridW / 7;
  const rowH = gridH / rows;

  // Weekday labels
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = `400 24px ${FONT}`;
  ctx.fillStyle = '#9a968e';
  WEEKDAYS.forEach((w, i) => {
    ctx.fillText(w, left + i * colW + colW / 2, top - 30);
  });

  // Hand-drawn faint pencil grid lines
  ctx.strokeStyle = 'rgba(85, 80, 72, 0.16)';
  ctx.lineWidth = 1.6;
  ctx.lineCap = 'round';
  for (let r = 0; r <= rows; r++) {
    const y = top + r * rowH;
    const pts: [number, number][] = [];
    for (let s = 0; s <= 10; s++) pts.push([left + (gridW * s) / 10, y]);
    ctx.stroke(new Path2D(wobblePath(pts, year * 100 + monthIndex * 31 + r * 17, 1.8)));
  }
  for (let c = 0; c <= 7; c++) {
    const x = left + c * colW;
    const pts: [number, number][] = [];
    for (let s = 0; s <= 8; s++) pts.push([x, top + (gridH * s) / 8]);
    ctx.stroke(new Path2D(wobblePath(pts, year * 100 + monthIndex * 53 + c * 23, 1.8)));
  }

  // Cells
  for (let d = 1; d <= daysInMonth; d++) {
    const idx = firstDow + d - 1;
    const col = idx % 7;
    const row = Math.floor(idx / 7);
    const x0 = left + col * colW;
    const y0 = top + row * rowH;
    const dk = formatDateKey(new Date(year, monthIndex, d));
    const info = getLunarDayInfo(dk);
    const entry = entries[dk];
    const content = resolveContent(info, entry);
    const seed = hashString(dk);

    // Mood blush
    if (entry?.moodDabs.length) {
      ctx.save();
      ctx.fillStyle = entry.moodDabs[0].color;
      ctx.beginPath();
      ctx.arc(x0 + colW * 0.78, y0 + rowH * 0.25, 22, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    // Date number
    ctx.textAlign = 'left';
    ctx.textBaseline = 'top';
    ctx.fillStyle = INK;
    ctx.font = `700 32px ${FONT}`;
    ctx.fillText(String(d), x0 + 18, y0 + 14);

    // Lunar / solar term
    ctx.textAlign = 'right';
    ctx.font = `400 19px ${FONT}`;
    ctx.fillStyle = info.solarTerm ? '#9a6d65' : '#9c9890';
    ctx.fillText(info.solarTerm || info.lunarDayText, x0 + colW - 16, y0 + 20);

    // Mini illustration or AI poster
    const heyteaArt = HEYTEA_ART_MAP[content.illu];
    if (entry?.showCustomPoster && entry.customPosterDataUrl) {
      try {
        const img = await loadImg(entry.customPosterDataUrl);
        const boxW = colW - 44;
        const boxH = rowH - 86;
        const k = Math.min(boxW / img.width, boxH / img.height);
        const iw = img.width * k;
        const ih = img.height * k;
        ctx.drawImage(img, x0 + (colW - iw) / 2, y0 + 52 + (boxH - ih) / 2, iw, ih);
      } catch {
        /* ignore broken image */
      }
    } else if (heyteaArt) {
      try {
        const img = await loadImg(heyteaArt.src);
        const sz = Math.min(colW * 0.56, rowH * 0.56);
        ctx.save();
        ctx.globalCompositeOperation = 'multiply';
        ctx.drawImage(img, x0 + (colW - sz) / 2, y0 + 42, sz, sz);
        ctx.restore();
      } catch {
        /* ignore */
      }
      ctx.textAlign = 'center';
      ctx.textBaseline = 'bottom';
      ctx.fillStyle = '#5c5a55';
      ctx.font = `400 20px ${FONT}`;
      ctx.fillText(content.title.slice(0, 6), x0 + colW / 2, y0 + rowH - 12);
    } else {
      const illu = buildIllustration(content.illu, seed);
      const sz = Math.min(colW * 0.44, rowH * 0.48);
      ctx.save();
      ctx.translate(x0 + (colW - sz) / 2, y0 + 46);
      ctx.scale(sz / 100, sz / 100);
      illu.blobs.forEach((b) => {
        ctx.fillStyle = b.color;
        ctx.fill(new Path2D(b.d));
      });
      ctx.strokeStyle = INK;
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      illu.strokes.forEach((s) => {
        ctx.lineWidth = s.w * 1.1;
        ctx.stroke(new Path2D(s.d));
      });
      ctx.restore();

      // Short title at bottom of cell
      ctx.textAlign = 'center';
      ctx.textBaseline = 'bottom';
      ctx.fillStyle = '#5c5a55';
      ctx.font = `400 20px ${FONT}`;
      ctx.fillText(content.title.slice(0, 6), x0 + colW / 2, y0 + rowH - 12);
    }
  }

  return savePng(canvas, `拙纸日历-${year}年${monthIndex + 1}月大表`);
}
