import masterRaw from '../content/handwritten-poster.prompt.en.json?raw';
import type { LunarDayInfo } from '../types';
import type { ResolvedContent } from '../content/phrases';

/**
 * Builds "verbatim master prompt + USER_BRIEF" exactly as the clumsy-handwriting
 * skill requires. The master is never edited, summarised or reordered.
 */
export function buildPrompt(info: LunarDayInfo, c: ResolvedContent): string {
  const lines = [
    `主题：${c.title}`,
    c.sub1 ? `短句：${c.sub1}` : '',
    c.sub2 ? `短句：${c.sub2}` : '',
    `日期：${info.year}年${info.month}月${info.day}日 ${info.weekdayFull}`,
    `农历：${info.lunarFullText}${info.solarTerm ? '，' + info.solarTerm : ''}`,
  ].filter(Boolean);
  return `${masterRaw}\n\nUSER_BRIEF:\n${lines.join('\n')}\n`;
}

/** Downscale an uploaded poster so IndexedDB stays small. */
export function fileToDataUrl(file: File, maxSide = 1800): Promise<string> {
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      const k = Math.min(1, maxSide / Math.max(img.width, img.height));
      const c = document.createElement('canvas');
      c.width = Math.round(img.width * k);
      c.height = Math.round(img.height * k);
      c.getContext('2d')!.drawImage(img, 0, 0, c.width, c.height);
      URL.revokeObjectURL(url);
      resolve(c.toDataURL('image/jpeg', 0.9));
    };
    img.onerror = () => reject(new Error('图片读取失败'));
    img.src = url;
  });
}
