import { useEffect, useMemo, useRef, useState } from 'react';
import { ACCENT_COLORS, type DayEntry, type ExportAspect } from '../types';
import { addDays, formatDateKey, getLunarDayInfo, getTodayKey, hashString, parseDateKey, seededRandom } from '../utils/lunar';
import { hasRecord, resolveContent } from '../content/phrases';
import { buildPrompt, fileToDataUrl } from '../utils/prompt';
import { downloadText, renderPoster, savePng } from '../utils/poster';
import { makeBackup, parseBackup } from '../utils/storage';
import { buildIllustration, ILLUS, ILLUSTRATION_IDS } from '../utils/shapes';
import { HEYTEA_ART_LIST, HEYTEA_ART_MAP } from '../content/heyteaArt';
import { INK } from '../utils/layout';

export function Sheet({ onClose, children, title }: { onClose: () => void; children: React.ReactNode; title?: string }) {
  return (
    <div className="sheet-wrap" onPointerDown={(e) => e.target === e.currentTarget && onClose()}>
      <div className="sheet">
        <button className="x" onClick={onClose} aria-label="关闭">×</button>
        {title && <h2>{title}</h2>}
        {children}
      </div>
    </div>
  );
}

export function MonthSheet(p: {
  date: string;
  entries: Record<string, DayEntry>;
  onPick: (k: string) => void;
  onClose: () => void;
}) {
  const d0 = parseDateKey(p.date);
  const [ym, setYm] = useState({ y: d0.getFullYear(), m: d0.getMonth() });
  const today = getTodayKey();
  const first = new Date(ym.y, ym.m, 1).getDay();
  const count = new Date(ym.y, ym.m + 1, 0).getDate();
  const shift = (n: number) => {
    const d = new Date(ym.y, ym.m + n, 1);
    setYm({ y: d.getFullYear(), m: d.getMonth() });
  };
  const cells: (number | null)[] = [...Array(first).fill(null), ...Array.from({ length: count }, (_, i) => i + 1)];
  return (
    <Sheet onClose={p.onClose}>
      <div className="month-head">
        <button onClick={() => shift(-1)}>‹</button>
        <span className="hand-title">{ym.y} 年 {ym.m + 1} 月</span>
        <button onClick={() => shift(1)}>›</button>
      </div>
      <div className="month-grid">
        {['日', '一', '二', '三', '四', '五', '六'].map((w) => (
          <i key={w} className="wk">{w}</i>
        ))}
        {cells.map((n, i) => {
          if (n === null) return <i key={i} />;
          const key = formatDateKey(new Date(ym.y, ym.m, n));
          const r = seededRandom(hashString(key));
          const rec = hasRecord(p.entries[key]);
          return (
            <button
              key={i}
              className={`day ${key === p.date ? 'sel' : ''} ${key === today ? 'today' : ''}`}
              style={{ transform: `translate(${(r() - 0.5) * 4}px,${(r() - 0.5) * 5}px) rotate(${(r() - 0.5) * 8}deg)`, fontWeight: r() > 0.6 ? 700 : 400 }}
              onClick={() => p.onPick(key)}
            >
              {n}
              {rec && <b className="dot" />}
            </button>
          );
        })}
      </div>
      <button className="link" onClick={() => p.onPick(today)}>回到今天</button>
    </Sheet>
  );
}

export function PileSheet(p: { entries: Record<string, DayEntry>; onPick: (k: string) => void; onClose: () => void }) {
  const torn = Object.values(p.entries)
    .filter((e) => e.tornAt)
    .sort((a, b) => b.dateKey.localeCompare(a.dateKey));
  return (
    <Sheet onClose={p.onClose} title={`撕下来的 ${torn.length} 张纸`}>
      {torn.length === 0 && <p className="muted">还没有撕过。向下或向旁边拖走今天的日历页试试。</p>}
      <div className="pile-wall">
        {torn.map((e) => {
          const info = getLunarDayInfo(e.dateKey);
          const c = resolveContent(info, e);
          const art = HEYTEA_ART_MAP[c.illu];
          const r = seededRandom(hashString(e.dateKey));
          const tilt = (r() - 0.5) * 5;
          const hasBack = Boolean(e.diary?.trim() || (e.todos && e.todos.length > 0));
          return (
            <button
              key={e.dateKey}
              className="pile-card"
              style={{ transform: `rotate(${tilt.toFixed(2)}deg)` }}
              onClick={() => p.onPick(e.dateKey)}
            >
              <span className="pile-tear-edge" aria-hidden />
              <div className="pile-card-top">
                <span className="pile-date">{info.month}.{info.day}</span>
                <span className="pile-vtitle">{c.title}</span>
              </div>
              <div className="pile-card-art">
                {e.showCustomPoster && e.customPosterDataUrl ? (
                  <img src={e.customPosterDataUrl} alt="" />
                ) : art ? (
                  <img src={art.src} alt={art.label} />
                ) : null}
              </div>
              <div className="pile-card-foot">
                <span>{info.lunarFullText}</span>
                {hasBack && <span className="pile-back-dot" title="背面有小记">记</span>}
              </div>
            </button>
          );
        })}
      </div>
    </Sheet>
  );
}

export function AISheet(p: {
  dateKey: string;
  entry?: DayEntry;
  onPoster: (url: string | undefined, show: boolean) => void;
  onClose: () => void;
  toast: (s: string) => void;
}) {
  const info = getLunarDayInfo(p.dateKey);
  const content = resolveContent(info, p.entry);
  const prompt = useMemo(() => buildPrompt(info, content), [info, content]);
  const file = useRef<HTMLInputElement>(null);
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(prompt);
      p.toast('已复制完整 Prompt');
    } catch {
      p.toast('复制失败，请手动选择文本');
    }
  };
  return (
    <Sheet onClose={p.onClose} title="用 AI 画这一天">
      <p className="muted">复制下面的完整母版 Prompt（逐字原文 + 今天的 USER_BRIEF），拿去任意生图工具；画好后把图贴回来。</p>
      <textarea className="prompt" readOnly value={prompt} />
      <div className="row">
        <button className="btn" onClick={copy}>复制 Prompt</button>
        <button className="btn" onClick={() => file.current?.click()}>贴入成品图</button>
        {p.entry?.customPosterDataUrl && (
          <>
            <button className="btn" onClick={() => p.onPoster(p.entry!.customPosterDataUrl, !p.entry!.showCustomPoster)}>
              {p.entry.showCustomPoster ? '显示手绘页' : '显示成品图'}
            </button>
            <button className="btn" onClick={() => p.onPoster(undefined, false)}>移除</button>
          </>
        )}
      </div>
      <input
        ref={file}
        type="file"
        accept="image/*"
        hidden
        onChange={async (e) => {
          const f = e.target.files?.[0];
          if (!f) return;
          try {
            p.onPoster(await fileToDataUrl(f), true);
            p.toast('已贴到这一天');
            p.onClose();
          } catch {
            p.toast('图片读取失败');
          }
        }}
      />
    </Sheet>
  );
}

export function ExportSheet(p: { dateKey: string; entry?: DayEntry; onClose: () => void; toast: (s: string) => void }) {
  const [aspect, setAspect] = useState<ExportAspect>('3:4');
  const [shareMode, setShareMode] = useState(false);
  const cv = useRef<HTMLCanvasElement>(null);
  const info = getLunarDayInfo(p.dateKey);
  const content = resolveContent(info, p.entry);
  useEffect(() => {
    if (cv.current) {
      renderPoster(cv.current, aspect, info, content, p.entry, { shareMode });
    }
  }, [aspect, shareMode, p.dateKey, p.entry]);
  return (
    <Sheet onClose={p.onClose} title="导出这一页">
      <div className="row tabs">
        {(['3:4', '9:16', '16:9'] as ExportAspect[]).map((a) => (
          <button key={a} className={`btn ${a === aspect ? 'on' : ''}`} onClick={() => setAspect(a)}>
            {a === '3:4' ? '3:4 海报' : a === '9:16' ? '9:16 手机' : '16:9 横屏'}
          </button>
        ))}
      </div>
      <div className="row tabs" style={{ marginTop: 8 }}>
        <button className={`btn ${!shareMode ? 'on' : ''}`} onClick={() => setShareMode(false)}>
          纯净版（零水印）
        </button>
        <button className={`btn ${shareMode ? 'on' : ''}`} onClick={() => setShareMode(true)}>
          落款版（极淡印章）
        </button>
      </div>
      <canvas ref={cv} className="preview" />
      <button
        className="btn big"
        onClick={async () =>
          p.toast(
            await savePng(
              cv.current!,
              `拙纸日历-${p.dateKey}-${aspect.replace(':', 'x')}-${shareMode ? 'seal' : 'clean'}`,
            ),
          )
        }
      >
        保存图片
      </button>
    </Sheet>
  );
}

export function BackupSheet(p: {
  entries: Record<string, DayEntry>;
  monthNotes: Record<string, string>;
  onImport: (data: { entries: DayEntry[]; monthNotes: Record<string, string> }) => void;
  onClose: () => void;
  toast: (s: string) => void;
}) {
  const file = useRef<HTMLInputElement>(null);
  return (
    <Sheet onClose={p.onClose} title="备份与换设备">
      <p className="muted">所有内容只存在这台设备的浏览器/应用里。换设备前导出备份，到新设备导入即可。</p>
      <div className="row">
        <button className="btn" onClick={() => downloadText(makeBackup(p.entries, p.monthNotes), `拙纸日历备份-${getTodayKey()}.json`)}>导出备份</button>
        <button className="btn" onClick={() => file.current?.click()}>导入备份</button>
      </div>
      <input
        ref={file}
        type="file"
        accept="application/json,.json"
        hidden
        onChange={async (e) => {
          const f = e.target.files?.[0];
          if (!f) return;
          try {
            const parsed = parseBackup(await f.text());
            p.onImport(parsed);
            p.toast(`已导入 ${parsed.entries.length} 页`);
            p.onClose();
          } catch (err) {
            p.toast((err as Error).message);
          }
        }}
      />
      <ColorKey />
    </Sheet>
  );
}

function ColorKey() {
  return (
    <div className="swatch-note">
      {ACCENT_COLORS.map((c) => (
        <i key={c.key} style={{ background: c.softHex }} title={c.label} />
      ))}
    </div>
  );
}

export function IlluSheet(p: {
  current: string;
  onPick: (id: string) => void;
  onClose: () => void;
}) {
  const [cat, setCat] = useState<'全部' | '小人' | '静物'>('全部');
  const [query, setQuery] = useState('');
  const charCount = useMemo(() => HEYTEA_ART_LIST.filter((a) => a.category === '小人').length, []);
  const objCount = HEYTEA_ART_LIST.length - charCount;
  const filtered = useMemo(() => {
    const q = query.trim();
    return HEYTEA_ART_LIST.filter((a) => {
      if (cat !== '全部' && a.category !== cat) return false;
      if (q && !a.label.includes(q) && !a.title.includes(q)) return false;
      return true;
    });
  }, [cat, query]);

  return (
    <Sheet onClose={p.onClose} title={`挑一幅插画（${HEYTEA_ART_LIST.length} 幅）`}>
      <p className="muted" style={{ marginTop: 0 }}>
        喜茶风细线淡彩图库（{HEYTEA_ART_LIST.length} 幅不重样 · 发呆小人 {charCount} 幅 &amp; 烟火静物 {objCount} 幅）
      </p>
      <div className="row tabs" style={{ marginBottom: 10 }}>
        {(['全部', '小人', '静物'] as const).map((c) => (
          <button key={c} className={`btn ${cat === c ? 'on' : ''}`} onClick={() => setCat(c)}>
            {c === '全部' ? `全部 ${HEYTEA_ART_LIST.length}` : c === '小人' ? `小人 ${charCount}` : `静物 ${objCount}`}
          </button>
        ))}
        <input
          type="search"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="搜关键词（如 西瓜/猫/茶）"
          style={{
            flex: '1 1 130px',
            minWidth: 120,
            padding: '6px 10px',
            borderRadius: 999,
            border: '1px solid #d8d3c8',
            background: '#faf8f3',
            fontSize: 13,
            color: '#222',
            outline: 'none',
          }}
        />
      </div>
      <div className="illu-grid heytea-grid">
        {filtered.map((art) => (
          <button
            key={art.id}
            className={`illu-item heytea-item ${art.id === p.current ? 'sel' : ''}`}
            onClick={() => p.onPick(art.id)}
            title={`${art.label}（${art.category}）`}
          >
            <img src={art.src} alt={art.label} loading="lazy" decoding="async" />
            <span>{art.label}</span>
          </button>
        ))}
      </div>

      <p className="muted" style={{ marginTop: 18 }}>
        备用简笔线稿库（{ILLUSTRATION_IDS.length} 幅）
      </p>
      <div className="illu-grid">
        {ILLUSTRATION_IDS.map((id, idx) => {
          const built = buildIllustration(id, idx * 97 + 13);
          const def = ILLUS[id];
          return (
            <button
              key={id}
              className={`illu-item ${id === p.current ? 'sel' : ''}`}
              onClick={() => p.onPick(id)}
              title={def.label}
            >
              <svg viewBox="0 0 100 100">
                {built.blobs.map((b, i) => (
                  <path key={i} d={b.d} fill={b.color} />
                ))}
                {built.strokes.map((s, i) => (
                  <path
                    key={i}
                    d={s.d}
                    fill="none"
                    stroke={INK}
                    strokeWidth={s.w}
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                ))}
              </svg>
              <span>{def.label}</span>
            </button>
          );
        })}
      </div>
    </Sheet>
  );
}

export { addDays };
