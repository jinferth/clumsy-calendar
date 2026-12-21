import { HEYTEA_ART_LIST, type HeyteaArtDef } from './heyteaArt';

export interface CatalogArtItem {
  index: number; // 1..400
  id: string;
  title: string;
  sub1: string;
  sub2: string;
  note: string;
  accentHex: string;
  subjectEn: string;
  /** Points to `./art/<id>.png` once generated; falls back cleanly to one of the 12 shipped PNGs */
  fallbackArtId: string;
}

const ACCENTS = ['#b2c46d', '#95b2c4', '#9eb892', '#c9b086', '#d4a46a', '#cf8e86', '#8faec0', '#cc8f73'];

const SUBJECT_SEEDS: [string, string, string, string, string][] = [
  ['泡杯茶', '水开了慢慢倒', '茶香浮在空气里', '慢点喝', 'a ceramic teapot pouring pale green tea into a tiny cup'],
  ['发会呆', '窗外云很低', '什么都不想也挺好', '云在飘', 'a minimalist round-headed character staring lazily at a floating cloud'],
  ['买束花', '路过巷口花店', '带两支回家插瓶', '真好看', 'two slender wildflowers in a clear glass milk bottle'],
  ['吃碗面', '刚出锅冒热气', '呼噜呼噜最解压', '趁热吃', 'a steaming white porcelain noodle bowl with chopsticks and green onion'],
  ['晒被子', '阳台风很暖', '晚上会有太阳味', '暖洋洋', 'a small cat napping on a folded sunlit quilt over a balcony railing'],
  ['走一走', '不用开导航', '走到哪算哪', '随便逛', 'a minimalist character strolling with hands in pockets along a quiet path'],
  ['削苹果', '果皮不断', '今天应该挺顺', '脆脆的', 'a freshly peeled apple with a curling ribbon of peel and a small paring knife'],
  ['听雨声', '雨点敲窗户', '在家喝热茶最好', '滴答响', 'raindrops trailing down a wooden windowpane with a warm mug on the sill'],
  ['骑单车', '迎面吹来晚风', '车筐放着刚买的橘子', '吹吹风', 'a minimalist character riding a slender vintage bicycle with oranges in the basket'],
  ['写封信', '不发消息了', '认真写两行字', '慢慢写', 'a cream paper envelope sealed with a tiny sage-green sticker and a wooden pencil'],
  ['煮饺子', '水滚了加凉水', '圆滚滚浮上来', '蘸点醋', 'five plump hand-pinched dumplings on a blue-rimmed ceramic plate'],
  ['看月亮', '今晚月牙很细', '像挂在树梢的钩', '晚安呀', 'a tiny minimalist character sitting on a pale crescent moon dangling a star'],
  ['吃西瓜', '冰在冰箱一下午', '一勺挖到最中间', '好清甜', 'a chilled wedge of watermelon with a small metal spoon beside it'],
  ['烤面包', '边缘微焦', '抹一层薄薄黄油', '香喷喷', 'a warm slice of toast with a tiny pat of melting pale butter on a plate'],
  ['浇小树', '每天一点水', '不用急着长高', '长新叶', 'a minimalist character watering a slender sapling with a pale blue watering can'],
  ['推橘子', '小事一件一件来', '慢慢滚也能到', '滚呀滚', 'a tiny minimalist character playfully pushing a giant mandarin orange'],
  ['抱茶杯', '指尖有点凉', '捧住热杯子就好', '暖暖手', 'a tiny minimalist character hugging an oversized warm ceramic teacup'],
  ['捡银杏', '夹在常读的书里', '把秋天留久一点', '金灿灿', 'three delicate fan-shaped golden ginkgo leaves resting on an open book'],
  ['打个盹', '午后二十分钟', '醒来脑子轻很多', '别吵我', 'a curled-up cat sleeping beside a pair of round wire-frame glasses'],
  ['放风筝', '线握在手里', '心跟着飞一会儿', '飞高点', 'a minimalist character holding a string to a tiny diamond kite in the breeze'],
];

const VARIATIONS: [string, string][] = [
  ['清晨版', 'in soft morning light'],
  ['午后版', 'in quiet afternoon warmth'],
  ['傍晚版', 'in gentle twilight mood'],
  ['雨天版', 'with a few delicate raindrop lines'],
  ['微风版', 'with gentle curving wind wisps'],
  ['春日版', 'paired with a tiny spring sprout'],
  ['夏日版', 'paired with a tiny pale ice cube'],
  ['秋日版', 'paired with a fallen ochre leaf'],
  ['冬日版', 'paired with a tiny wisp of warm steam'],
  ['窗边版', 'resting beside a quiet windowsill'],
  ['桌角版', 'resting casually on a bare wooden corner'],
  ['草地版', 'resting lightly on a few blades of grass'],
  ['月下版', 'with a tiny crescent moon nearby'],
  ['云畔版', 'with a tiny sketchy cloud drifting nearby'],
  ['茶香版', 'beside a tiny ceramic teacup'],
  ['猫伴版', 'watched quietly by a tiny sitting cat'],
  ['花伴版', 'beside a single tiny wildflower'],
  ['石伴版', 'resting near two smooth river pebbles'],
  ['书伴版', 'resting beside a half-open paperback'],
  ['漫步版', 'accompanied by a tiny walking silhouette'],
];

function buildCatalog400(): CatalogArtItem[] {
  const list: CatalogArtItem[] = [];

  // First 12 are our shipped transparent PNG flagship artworks
  HEYTEA_ART_LIST.forEach((art: HeyteaArtDef, idx: number) => {
    list.push({
      index: idx + 1,
      id: art.id,
      title: art.title,
      sub1: art.sub1,
      sub2: art.sub2,
      note: art.note,
      accentHex: art.accentHex,
      subjectEn: art.label,
      fallbackArtId: art.id,
    });
  });

  // Fill entries 13..400 (388 unique daily themes & prompts)
  let seq = 13;
  for (let v = 0; v < VARIATIONS.length && seq <= 400; v++) {
    for (let s = 0; s < SUBJECT_SEEDS.length && seq <= 400; s++) {
      const [title, sub1, sub2, note, subj] = SUBJECT_SEEDS[s];
      const [, varEn] = VARIATIONS[v];
      const id = `art_${String(seq).padStart(3, '0')}`;
      const fallbackArtId = HEYTEA_ART_LIST[(seq * 5) % HEYTEA_ART_LIST.length].id;
      list.push({
        index: seq,
        id,
        title,
        sub1,
        sub2,
        note,
        accentHex: ACCENTS[seq % ACCENTS.length],
        subjectEn: `${subj}, ${varEn}`,
        fallbackArtId,
      });
      seq++;
    }
  }

  return list;
}

export const ART_CATALOG_400: CatalogArtItem[] = buildCatalog400();

/** Deterministic coprime step (gcd(137, 400) === 1) guarantees 400 consecutive days never repeat. */
export function getCatalogItemForDay(dayNum: number): CatalogArtItem {
  const n = ART_CATALOG_400.length;
  const idx = (((dayNum * 137) % n) + n) % n;
  return ART_CATALOG_400[idx];
}
