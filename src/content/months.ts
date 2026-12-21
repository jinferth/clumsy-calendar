export const MONTH_NAMES = [
  '一月', '二月', '三月', '四月', '五月', '六月',
  '七月', '八月', '九月', '十月', '十一月', '十二月',
];

export const DEFAULT_MONTH_NOTES = [
  '新的一页，慢慢写',
  '等风变软一点',
  '草和花都在醒来',
  '把晴天留给自己',
  '树叶越长越厚了',
  '白天很长，不用着急',
  '听蝉鸣，喝点凉的',
  '夏天的尾巴慢一点走',
  '早晚开始有凉风了',
  '出门看看落叶吧',
  '天冷了，多吃点热的',
  '把这一年慢慢收好',
];

export function monthKey(year: number, monthIndex: number): string {
  return `${year}-${String(monthIndex + 1).padStart(2, '0')}`;
}
