import { hashString, seededRandom } from '../utils/lunar';

export type SlipTier = 'common' | 'challenge' | 'rare';

export interface FortuneSlipDef {
  id: string;
  tier: SlipTier;
  badge: string;
  headline: string;
  body: string;
  seal: string;
}

export interface CollectedSlip {
  slipId: string;
  dateKey: string;
  drawnAt: number;
}

export const FORTUNE_SLIPS: FortuneSlipDef[] = [
  // 70% 日常治愈宜忌签 (28)
  { id: 'slip_c01', tier: 'common', badge: '上上签', headline: '今日宜提前十分钟下班', body: '天大的事留给明天，今晚的风只属于你自己。', seal: '宜' },
  { id: 'slip_c02', tier: 'common', badge: '小吉签', headline: '宜喝一口带冰的', body: '冰块撞到杯壁的声音，能把烦躁冲淡一半。', seal: '凉' },
  { id: 'slip_c03', tier: 'common', badge: '松弛签', headline: '宜发呆十分钟', body: '不用假装很忙，云朵从不赶 DDL。', seal: '闲' },
  { id: 'slip_c04', tier: 'common', badge: '暖胃签', headline: '宜吃一碗冒热气的面', body: '胃暖起来了，心里的褶皱也会慢慢熨平。', seal: '食' },
  { id: 'slip_c05', tier: 'common', badge: '留白签', headline: '忌回消息太着急', body: '允许自己慢半拍，世界不会因为十分钟停转。', seal: '慢' },
  { id: 'slip_c06', tier: 'common', badge: '晴朗签', headline: '今日宜晒五分钟太阳', body: '站到窗边闭上眼，把阳光存进外套口袋里。', seal: '光' },
  { id: 'slip_c07', tier: 'common', badge: '顺遂签', headline: '小事一件一件来', body: '别把明天的烦恼提前搬到今天的书桌上。', seal: '顺' },
  { id: 'slip_c08', tier: 'common', badge: '摸鱼签', headline: '合法偷懒许可', body: '经本台历批准，今日可心安理得走神三次。', seal: '准' },
  { id: 'slip_c09', tier: 'common', badge: '晚风签', headline: '宜绕一条远路回家', body: '拐角那棵树可能刚换了新颜色。', seal: '风' },
  { id: 'slip_c10', tier: 'common', badge: '好梦签', headline: '今晚宜早睡半小时', body: '把手机放远一点，枕头会接住所有疲惫。', seal: '眠' },
  { id: 'slip_c11', tier: 'common', badge: '清甜签', headline: '宜奖励自己一颗甜的', body: '不管今天过得怎样，你都值得一点甜头。', seal: '甜' },
  { id: 'slip_c12', tier: 'common', badge: '独处签', headline: '宜和自己待一会儿', body: '戴上耳机，把外面的喧嚣调成静音。', seal: '静' },
  { id: 'slip_c13', tier: 'common', badge: '翻篇签', headline: '不顺心的事已撕掉', body: '刚才那页已经过去了，新的一页干干净净。', seal: '新' },
  { id: 'slip_c14', tier: 'common', badge: '茶香签', headline: '宜慢慢泡一杯热茶', body: '看茶叶舒展开来，心情也会跟着松下来。', seal: '茶' },
  { id: 'slip_c15', tier: 'common', badge: '自在签', headline: '忌过度自我苛责', body: '做到七十分就已经很棒了，剩下三十分留给快乐。', seal: '可' },
  { id: 'slip_c16', tier: 'common', badge: '小确幸', headline: '好运正在路上', body: '可能是刚好赶上的绿灯，或者刚出炉的面包。', seal: '吉' },
  { id: 'slip_c17', tier: 'common', badge: '轻盈签', headline: '宜把眉头舒展开', body: '深吸一口气，再慢慢呼出来，肩膀放下去。', seal: '松' },
  { id: 'slip_c18', tier: 'common', badge: '治愈签', headline: '今日宜看点毛茸茸', body: '路边的小猫小狗都在认真晒太阳。', seal: '暖' },
  { id: 'slip_c19', tier: 'common', badge: '读书签', headline: '宜翻两页闲书', body: '不用做笔记，也不用看完，翻到哪页算哪页。', seal: '阅' },
  { id: 'slip_c20', tier: 'common', badge: '安稳签', headline: '一切都会慢慢变好', body: '急不来的事，交给时间和耐心就好。', seal: '安' },

  // 25% 趣味小挑战 (12)
  { id: 'slip_h01', tier: 'challenge', badge: '微挑战', headline: '抬头拍一朵今天的云', body: '哪怕只有一小块蓝天，也替今天留张底片。', seal: '拍' },
  { id: 'slip_h02', tier: 'challenge', badge: '微挑战', headline: '路过买一支喜欢的花', body: '不用等节日，插在喝完的玻璃瓶里就很好看。', seal: '花' },
  { id: 'slip_h03', tier: 'challenge', badge: '微挑战', headline: '不看手机散步 15 分钟', body: '只看路灯、树叶和路过的小店招牌。', seal: '走' },
  { id: 'slip_h04', tier: 'challenge', badge: '微挑战', headline: '给老朋友发个表情包', body: '不用找理由，随手问一句“最近过得怎么样”。', seal: '聊' },
  { id: 'slip_h05', tier: 'challenge', badge: '微挑战', headline: '翻到背面记一件小事', body: '双击卡片空白处，写下今天最舒服的一分钟。', seal: '记' },
  { id: 'slip_h06', tier: 'challenge', badge: '微挑战', headline: '换一首没听过的新歌', body: '在通勤或工作间隙，给耳朵换个新风景。', seal: '听' },
  { id: 'slip_h07', tier: 'challenge', badge: '微挑战', headline: '整理桌角 30 秒', body: '把顺手放着的小物件归位，心情瞬间敞亮。', seal: '理' },
  { id: 'slip_h08', tier: 'challenge', badge: '微挑战', headline: '认真夸自己一句', body: '不用谦虚，你今天确实撑过了不少琐事。', seal: '赞' },
  { id: 'slip_h09', tier: 'challenge', badge: '微挑战', headline: '喝完一大杯温水', body: '趁现在起身接一杯，顺便活动一下脖子。', seal: '水' },
  { id: 'slip_h10', tier: 'challenge', badge: '微挑战', headline: '挑一颗应季水果吃', body: '剥橘子或削苹果，闻一下指尖的清香。', seal: '果' },

  // 5% 稀有限定金边签 (6)
  { id: 'slip_r01', tier: 'rare', badge: '稀有限定 · 金边签', headline: '万事胜意 · 超级上上签', body: '抽中 5% 隐藏金签！愿你所念皆如愿，所行皆坦途。', seal: '锦' },
  { id: 'slip_r02', tier: 'rare', badge: '稀有限定 · 金边签', headline: '好柿连连 · 锦鲤附体', body: '好事正在排队敲门，今天请大胆期待一个小惊喜。', seal: '鲤' },
  { id: 'slip_r03', tier: 'rare', badge: '稀有限定 · 金边签', headline: '摸鱼免死金牌', body: '稀有金边凭证！今日无论怎么慢下来，都受幸运庇佑。', seal: '金' },
  { id: 'slip_r04', tier: 'rare', badge: '稀有限定 · 金边签', headline: '岁岁平安 · 御守签', body: '把这张金签收进签簿，保佑接下来的日子平顺温柔。', seal: '御' },
  { id: 'slip_r05', tier: 'rare', badge: '稀有限定 · 金边签', headline: '财神路过 · 顺风顺水', body: '意外之喜可能藏在角落里，记得保持好心情迎接。', seal: '旺' },
  { id: 'slip_r06', tier: 'rare', badge: '稀有限定 · 金边签', headline: '星月同辉 · 隐藏彩蛋签', body: '万千日子里刚好抽到这一张，祝你今晚做个好梦。', seal: '星' },
];

export const FORTUNE_SLIP_MAP: Record<string, FortuneSlipDef> = Object.fromEntries(
  FORTUNE_SLIPS.map((s) => [s.id, s]),
);

const COMMON_SLIPS = FORTUNE_SLIPS.filter((s) => s.tier === 'common');
const CHALLENGE_SLIPS = FORTUNE_SLIPS.filter((s) => s.tier === 'challenge');
const RARE_SLIPS = FORTUNE_SLIPS.filter((s) => s.tier === 'rare');

/** Weighted draw: 70% common, 25% challenge, 5% rare gold-edged slip */
export function drawFortuneSlip(dateKey: string, salt = Date.now()): FortuneSlipDef {
  const r = seededRandom(hashString(`${dateKey}|${salt}`));
  const roll = r();
  if (roll < 0.05) {
    return RARE_SLIPS[Math.floor(r() * RARE_SLIPS.length)];
  }
  if (roll < 0.3) {
    return CHALLENGE_SLIPS[Math.floor(r() * CHALLENGE_SLIPS.length)];
  }
  return COMMON_SLIPS[Math.floor(r() * COMMON_SLIPS.length)];
}

const SLIPS_KEY = 'clumsy-calendar-slips-v1';

export function loadCollectedSlips(): CollectedSlip[] {
  try {
    const raw = localStorage.getItem(SLIPS_KEY);
    if (!raw) return [];
    const arr = JSON.parse(raw);
    return Array.isArray(arr) ? arr : [];
  } catch {
    return [];
  }
}

export function saveCollectedSlips(list: CollectedSlip[]): void {
  try {
    localStorage.setItem(SLIPS_KEY, JSON.stringify(list));
  } catch {
    /* ignore */
  }
}
