import { HEYTEA_ART_LIST, HEYTEA_ART_MAP, type HeyteaArtDef } from '../content/heyteaArt';
import { hashString } from './lunar';

export interface MoodAiRequest {
  mood: string;
  dateKey: string;
  recipient?: string;
  occasion?: 'today' | 'birthday' | 'anniversary' | 'cheer';
  reroll?: number;
}

export interface MoodAiResult {
  title: string;
  sub1: string;
  sub2: string;
  note: string;
  artId: string;
  accentHex: string;
  source: 'ai' | 'local';
}

interface SemanticRule {
  keywords: string[];
  artHints: string[];
  titles: string[];
  pairs: [string, string, string][]; // [sub1, sub2, note]
  accent: string;
}

const RULES: SemanticRule[] = [
  {
    keywords: ['累', '加班', '疲惫', '困', '想睡', '熬夜', '躺平', '辛苦', '下班', '打工人', '社畜'],
    artHints: ['躺吊床', '泡脚', '打盹', '抱枕', '拖大枕头', '窝沙发', '靠大石头', '举着小白旗', '晒太阳', '热茶'],
    titles: ['歇一会', '慢一点', '今日停工', '先躺平'],
    pairs: [
      ['今天已经很棒了', '剩下的明天再说', '辛苦啦'],
      ['把闹钟关掉一会', '允许自己慢半拍', '歇歇脚'],
      ['世界不用你一个人扛', '先窝起来喘口气', '抱抱你'],
    ],
    accent: '#95b2c4',
  },
  {
    keywords: ['摸鱼', '偷懒', '不想干活', '划水', '发呆', '放空', '无聊', '摆烂'],
    artHints: ['发呆', '云上', '荡秋千', '吹泡泡', '坐椅子', '看蜗牛', '数云', '看时钟', '钓鱼'],
    titles: ['摸会鱼', '发会呆', '放空一下', '今日留白'],
    pairs: [
      ['正经事排到明天', '现在只负责看云', '别催我'],
      ['什么都不想也挺好', '发呆是合法的休息', '晃晃脚'],
      ['假装在认真思考', '其实魂早就飘走了', '嘘——'],
    ],
    accent: '#9ab38f',
  },
  {
    keywords: ['焦虑', '烦', '压力', '难过', '委屈', 'emo', '不开心', '沮丧', '哭', '迷茫', '失落'],
    artHints: ['抱膝', '靠大石头', '躲树叶下', '给花撑伞', '抱茶杯', '小猫', '看海', '雨中撑伞', '窗边'],
    titles: ['会好的', '没关系', '慢慢来', '云会散'],
    pairs: [
      ['不开心也不用硬撑', '先和自己待一会儿', '我在呢'],
      ['乌云只是路过而已', '坏情绪总会翻篇的', '会晴的'],
      ['小事一件一件解开', '走慢一点也不算输', '深呼吸'],
    ],
    accent: '#8faec0',
  },
  {
    keywords: ['开心', '快乐', '爽', '幸福', '好心情', '顺', '哈哈', '棒', '赞', '治愈', '满足', '幸运'],
    artHints: ['拿气球', '放风筝', '推大橘子', '吹蒲公英', '追蝴蝶', '骑单车', '抱大西瓜', '伸懒腰', '挥手'],
    titles: ['真开心', '今日大吉', '好心情', '刚刚好'],
    pairs: [
      ['今天连风都是甜的', '把这份轻快存起来', '真好呀'],
      ['没什么特别的大事', '就是觉得活着真好', '笑一下'],
      ['好事正在慢慢靠近', '顺顺利利过完今天', '耶——'],
    ],
    accent: '#d4a46a',
  },
  {
    keywords: ['茶', '奶茶', '咖啡', '美式', '拿铁', '喝', '渴', '微醺', '酒', '冰'],
    artHints: ['茶', '咖啡', '冰美式', '抹茶', '可可', '梅子酒', '手冲', '杯', '水壶'],
    titles: ['喝一杯', '慢慢喝', '续杯快乐', '茶香漫漫'],
    pairs: [
      ['大事小事放一边', '先喝一口冰的再说', '吨吨吨'],
      ['水开了香气浮起来', '时间也跟着慢了半拍', '真香呀'],
      ['续上一杯今日能量', '苦涩之后会回甘的', '干杯'],
    ],
    accent: '#9eb892',
  },
  {
    keywords: ['吃', '饿', '面', '饭', '西瓜', '甜品', '面包', '蛋糕', '烧烤', '火锅', '饺子', '水果', '橘子', '美食'],
    artHints: ['面', '西瓜', '牛角包', '饭团', '饺子', '红薯', '吐司', '布丁', '蛋挞', '橘子', '柿子', '小笼包'],
    titles: ['好好吃', '趁热吃', '干饭第一', '尝点甜'],
    pairs: [
      ['天大的事吃饱再说', '胃暖了心就踏实了', '真香！'],
      ['路过买了一点喜欢的', '平凡日子也要有滋味', '满足啦'],
      ['一口咬下今日份甜', '烦恼瞬间少了一半', '再来一口'],
    ],
    accent: '#cc8f73',
  },
  {
    keywords: ['雨', '下雨', '阴天', '台风', '潮湿', '听雨'],
    artHints: ['撑伞', '雨', '水坑', '窗', '晴天娃娃', '荷叶'],
    titles: ['听小雨', '踩水洼', '雨天慢行', '等天晴'],
    pairs: [
      ['雨点轻轻敲着窗户', '躲在屋里发呆最舒服', '滴答响'],
      ['出门记得带把小伞', '踩到水洼也没关系', '慢慢走'],
      ['被雨洗过的空气很清', '给心也放个雨天假', '真安静'],
    ],
    accent: '#8faec0',
  },
  {
    keywords: ['风', '散步', '逛', '出门', '旅行', '海', '山', '骑车', '公园', '远行', '自由', '下班走走'],
    artHints: ['单车', '散步', '看海', '火车', '帆船', '热气球', '行李箱', '露营', '微风', '沙滩'],
    titles: ['吹晚风', '去走走', '在路上', '换口气'],
    pairs: [
      ['不用特意打开导航', '拐个弯也许有好风景', '随便逛'],
      ['迎面吹来温柔的风', '把一天的褶皱吹平了', '好舒服'],
      ['哪怕只在附近转转', '也算给心情放了风', '出发吧'],
    ],
    accent: '#95b2c4',
  },
  {
    keywords: ['猫', '狗', '宠物', '毛孩子', '小动物', '治愈'],
    artHints: ['猫', '狗', '柴犬', '兔子', '小熊', '熊猫', '小鸟', '小鸭'],
    titles: ['毛茸茸', '吸口猫', '摇尾巴', '别吵它'],
    pairs: [
      ['学学小动物的松弛', '困了就睡，饿了就吃', '摸摸头'],
      ['被毛茸茸治愈了', '坏心情瞬间清空', '好乖呀'],
      ['世界很吵的时候', '还好有小可爱陪着', '贴贴'],
    ],
    accent: '#cbb389',
  },
  {
    keywords: ['书', '学习', '写', '日记', '考试', '复习', '画画', '音乐', '黑胶', '听歌', '电影'],
    artHints: ['书', '日记', '黑胶', '耳机', '画画', '吉他', '相机', '银杏', '写信'],
    titles: ['读几页', '听首歌', '静一静', '记下来'],
    pairs: [
      ['不用一口气读完', '翻到哪页算哪页', '夹书签'],
      ['戴上耳机隔开喧嚣', '世界只剩喜欢的旋律', '单曲循环'],
      ['把今天轻轻写下来', '以后翻开都是光', '慢慢写'],
    ],
    accent: '#c9b086',
  },
  {
    keywords: ['想念', '喜欢', '爱', '朋友', '恋人', '对象', '一起', '见面', '约会', '牵手', '浪漫', '陪伴'],
    artHints: ['两人', '一起', '并肩', '共撑', '碰杯', '背靠背', '互相递', '寄信', '花'],
    titles: ['想见你', '一起吧', '有人陪', '小确幸'],
    pairs: [
      ['风很好，月色也好', '刚好有点想见你', '真想你'],
      ['不用说太多的话', '并肩走一段就很安心', '贴贴呀'],
      ['把今天攒的小甜事', '留到见面时说给你听', '慢点聊'],
    ],
    accent: '#cf8e86',
  },
  {
    keywords: ['夜', '晚安', '失眠', '睡不着', '星星', '月亮', '凌晨', '深夜'],
    artHints: ['月亮', '星星', '夜灯', '灯笼', '萤火虫', '孔明灯', '猫头鹰'],
    titles: ['晚安呀', '数星星', '月亮亮了', '早点睡'],
    pairs: [
      ['今晚的月亮很温柔', '把心事交给夜风吧', '好梦'],
      ['睡不着也不用焦虑', '闭上眼歇一会儿就好', '晚安'],
      ['一天安稳落幕了', '明天醒来又是新的一页', '熄灯啦'],
    ],
    accent: '#d6c88b',
  },
  {
    keywords: ['雪', '冷', '冬', '暖', '取暖', '围巾', '烤火', '冬天'],
    artHints: ['雪', '围巾', '烤火', '暖水袋', '腊梅', '围炉', '热可可', '红薯'],
    titles: ['暖洋洋', '添件衣', '等初雪', '暖暖手'],
    pairs: [
      ['外面风有点凉了', '记得把自己裹暖和', '热乎乎'],
      ['捧一杯冒热气的饮品', '冬天其实也很温柔', '暖手呀'],
      ['天冷就慢一点过', '适合烤火和想念', '别着凉'],
    ],
    accent: '#cc8f73',
  },
];

function scoreArtForMood(art: HeyteaArtDef, mood: string, hints: string[]): number {
  let score = 0;
  const hay = `${art.label} ${art.title} ${art.sub1} ${art.sub2}`;
  // Direct character overlap with user's mood
  for (const ch of mood) {
    if (ch.trim() && !'的了是在我有就都也很不这那吧呀呢啊吗，。！？、 '.includes(ch)) {
      if (art.label.includes(ch)) score += 6;
      else if (hay.includes(ch)) score += 2;
    }
  }
  for (const h of hints) {
    if (art.label.includes(h)) score += 14;
    else if (hay.includes(h)) score += 5;
  }
  // Slight preference for minimalist characters (they carry emotion best on Xiaohongshu)
  if (art.category === '小人') score += 3;
  return score;
}

export function pickCandidateArts(mood: string, occasion?: MoodAiRequest['occasion'], limit = 36): HeyteaArtDef[] {
  const hints: string[] = [];
  if (occasion === 'birthday') hints.push('蜡烛', '蛋糕', '许愿', '气球', '花', '干杯', '碰杯', '布丁');
  else if (occasion === 'anniversary') hints.push('两人', '一起', '月亮', '并肩', '共撑', '碰杯', '寄信', '花');
  else if (occasion === 'cheer') hints.push('橘子', '阳光', '风筝', '小树', '挥手', '气球', '向日葵');

  for (const r of RULES) {
    if (r.keywords.some((k) => mood.includes(k))) {
      hints.push(...r.artHints);
    }
  }

  const scored = HEYTEA_ART_LIST.map((art) => ({
    art,
    score: scoreArtForMood(art, mood, hints),
  })).sort((a, b) => b.score - a.score);

  const top = scored.slice(0, limit).map((s) => s.art);
  // Ensure variety if nothing matched strongly
  if (scored[0].score <= 3) {
    const h = hashString(mood || 'clumsy');
    const step = 11;
    const mixed: HeyteaArtDef[] = [];
    for (let i = 0; i < limit; i++) {
      mixed.push(HEYTEA_ART_LIST[(h + i * step) % HEYTEA_ART_LIST.length]);
    }
    return mixed;
  }
  return top;
}

export function localGenerateMoodPage(req: MoodAiRequest): MoodAiResult {
  const mood = req.mood.trim();
  const salt = req.reroll ?? 0;
  const seed = hashString(`${mood}|${req.dateKey}|${req.recipient ?? ''}|${req.occasion ?? 'today'}|${salt}`);
  const candidates = pickCandidateArts(mood, req.occasion, 24);
  const chosenArt = candidates[salt % Math.min(8, candidates.length)] ?? HEYTEA_ART_LIST[seed % HEYTEA_ART_LIST.length];

  // Special gift card mode: "写给 TA"
  if (req.recipient && req.recipient.trim()) {
    const to = req.recipient.trim().slice(0, 6);
    if (req.occasion === 'birthday') {
      return {
        title: '生日快乐',
        sub1: `给 ${to} 的这一页`,
        sub2: mood ? mood.slice(0, 11) : '愿你岁岁常欢愉，万事皆顺意',
        note: '许个愿吧',
        artId: chosenArt.id,
        accentHex: '#cf8e86',
        source: 'local',
      };
    }
    if (req.occasion === 'anniversary') {
      return {
        title: '值得记住',
        sub1: `写给 ${to} 的纪念日`,
        sub2: mood ? mood.slice(0, 11) : '感谢这一年慢慢陪我走过',
        note: '岁岁年年',
        artId: chosenArt.id,
        accentHex: '#d4a46a',
        source: 'local',
      };
    }
    return {
      title: '送你一页',
      sub1: `致 ${to}`,
      sub2: mood ? mood.slice(0, 11) : '愿你今天也被温柔以待',
      note: '收好啦',
      artId: chosenArt.id,
      accentHex: chosenArt.accentHex,
      source: 'local',
    };
  }

  // Find matching mood rule
  const matched = RULES.filter((r) => r.keywords.some((k) => mood.includes(k)));
  if (matched.length > 0) {
    const rule = matched[salt % matched.length];
    const title = rule.titles[(seed + salt) % rule.titles.length];
    const [sub1, sub2, note] = rule.pairs[(seed + salt) % rule.pairs.length];
    return {
      title,
      sub1: mood.length >= 4 && mood.length <= 10 && salt % 2 === 0 ? mood : sub1,
      sub2,
      note,
      artId: chosenArt.id,
      accentHex: rule.accent,
      source: 'local',
    };
  }

  // Graceful poetic fallback for any free-form sentence
  const clean = mood.replace(/[。！!？?]+$/g, '');
  const shortTitle =
    clean.length >= 2 && clean.length <= 4
      ? clean
      : chosenArt.title.slice(0, 4);
  const sub1 = clean.length > 4 ? clean.slice(0, 10) : chosenArt.sub1;
  const sub2 = clean.length > 10 ? clean.slice(10, 20) : chosenArt.sub2;

  return {
    title: shortTitle,
    sub1,
    sub2,
    note: chosenArt.note || '刚刚好',
    artId: chosenArt.id,
    accentHex: chosenArt.accentHex,
    source: 'local',
  };
}

export async function generateMoodPage(req: MoodAiRequest): Promise<MoodAiResult> {
  const candidates = pickCandidateArts(req.mood, req.occasion, 36).map((a) => ({
    id: a.id,
    label: a.label,
    category: a.category,
  }));

  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 9000);
    const res = await fetch('/api/mood', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        mood: req.mood,
        dateKey: req.dateKey,
        recipient: req.recipient || '',
        occasion: req.occasion || 'today',
        reroll: req.reroll ?? 0,
        candidates,
      }),
      signal: controller.signal,
    });
    clearTimeout(timer);

    if (res.ok) {
      const data = (await res.json()) as Partial<MoodAiResult>;
      if (data.title && data.artId && HEYTEA_ART_MAP[data.artId]) {
        const art = HEYTEA_ART_MAP[data.artId];
        return {
          title: String(data.title).trim().slice(0, 4),
          sub1: String(data.sub1 ?? art.sub1).trim().slice(0, 12),
          sub2: String(data.sub2 ?? art.sub2).trim().slice(0, 12),
          note: String(data.note ?? art.note).trim().slice(0, 5),
          artId: art.id,
          accentHex: data.accentHex || art.accentHex,
          source: 'ai',
        };
      }
    }
  } catch {
    // Offline, local dev, Electron desktop, or rate-limited -> fall back smoothly
  }

  return localGenerateMoodPage(req);
}
