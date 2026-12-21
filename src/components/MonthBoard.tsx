import { useMemo, useState } from 'react';
import { ChevronLeft, ChevronRight, Download, LayoutGrid, RotateCcw } from 'lucide-react';
import type { DayEntry } from '../types';
import { formatDateKey, getLunarDayInfo, getTodayKey, hashString, seededRandom } from '../utils/lunar';
import { resolveContent } from '../content/phrases';
import { buildIllustration, wobblePath } from '../utils/shapes';
import { HEYTEA_ART_MAP } from '../content/heyteaArt';
import { DEFAULT_MONTH_NOTES, MONTH_NAMES, monthKey } from '../content/months';
import { INK } from '../utils/layout';
import { exportMonthBoardPng } from '../utils/monthExport';

const WEEKDAYS = ['日', '一', '二', '三', '四', '五', '六'];

interface MonthBoardProps {
  year: number;
  monthIndex: number; // 0..11
  selectedDate: string;
  entries: Record<string, DayEntry>;
  monthNotes: Record<string, string>;
  onChangeMonth: (year: number, monthIndex: number) => void;
  onSelectDay: (dateKey: string) => void;
  onOpenYear: () => void;
  onUpdateMonthNote: (key: string, value: string) => void;
  toast: (msg: string) => void;
}

export default function MonthBoard(p: MonthBoardProps) {
  const { year, monthIndex, entries, monthNotes } = p;
  const todayKey = getTodayKey();
  const mk = monthKey(year, monthIndex);
  const currentNote = monthNotes[mk] ?? DEFAULT_MONTH_NOTES[monthIndex];
  const [editingNote, setEditingNote] = useState(false);
  const [exporting, setExporting] = useState(false);

  const firstDow = new Date(year, monthIndex, 1).getDay();
  const daysInMonth = new Date(year, monthIndex + 1, 0).getDate();
  const rows = Math.ceil((firstDow + daysInMonth) / 7);
  const totalCells = rows * 7;

  // Hand-drawn faint pencil grid lines in 700 x (rows*100) viewBox
  const gridLines = useMemo(() => {
    const W = 700;
    const H = rows * 100;
    const lines: string[] = [];
    for (let r = 0; r <= rows; r++) {
      const y = r * 100;
      const pts: [number, number][] = [];
      for (let s = 0; s <= 10; s++) pts.push([(W * s) / 10, y]);
      lines.push(wobblePath(pts, year * 100 + monthIndex * 31 + r * 17, 1.3));
    }
    for (let c = 0; c <= 7; c++) {
      const x = c * 100;
      const pts: [number, number][] = [];
      for (let s = 0; s <= 8; s++) pts.push([x, (H * s) / 8]);
      lines.push(wobblePath(pts, year * 100 + monthIndex * 53 + c * 23, 1.3));
    }
    return { W, H, lines };
  }, [year, monthIndex, rows]);

  const shiftMonth = (delta: number) => {
    const dt = new Date(year, monthIndex + delta, 1);
    p.onChangeMonth(dt.getFullYear(), dt.getMonth());
  };

  const handleExport = async () => {
    if (exporting) return;
    setExporting(true);
    try {
      const msg = await exportMonthBoardPng(year, monthIndex, entries, currentNote);
      p.toast(msg);
    } catch {
      p.toast('导出失败');
    } finally {
      setExporting(false);
    }
  };

  return (
    <div className="board-wrap">
      {/* Top navigation bar */}
      <header className="board-nav">
        <div className="year-ctl">
          <button onClick={() => p.onChangeMonth(year - 1, monthIndex)} title="上一年">
            <ChevronLeft size={16} />
          </button>
          <span className="year-num">{year}</span>
          <button onClick={() => p.onChangeMonth(year + 1, monthIndex)} title="下一年">
            <ChevronRight size={16} />
          </button>
        </div>

        <div className="month-tabs" role="tablist" aria-label="12个月份">
          {MONTH_NAMES.map((name, i) => (
            <button
              key={name}
              role="tab"
              aria-selected={i === monthIndex}
              className={`m-tab ${i === monthIndex ? 'on' : ''}`}
              onClick={() => p.onChangeMonth(year, i)}
            >
              {i + 1}月
            </button>
          ))}
        </div>

        <div className="board-actions">
          <button className="act-btn" onClick={p.onOpenYear} title="全年12个月缩略总览">
            <LayoutGrid size={16} />
            <span>全年</span>
          </button>
          <button
            className="act-btn"
            onClick={() => {
              const now = new Date();
              p.onChangeMonth(now.getFullYear(), now.getMonth());
            }}
            title="回到本月"
          >
            <RotateCcw size={15} />
            <span>今月</span>
          </button>
          <button className="act-btn" onClick={handleExport} disabled={exporting} title="导出本月大表高清 PNG">
            <Download size={16} />
            <span>{exporting ? '导出中…' : '导出大表'}</span>
          </button>
        </div>
      </header>

      {/* Main white-paper month sheet */}
      <main className="board-sheet">
        <div className="paper-noise" />

        <div className="board-head">
          <div className="board-title-group">
            <button className="arrow-ghost" onClick={() => shiftMonth(-1)} title="上个月">
              <ChevronLeft size={20} />
            </button>
            <h1 className="board-month-title">{MONTH_NAMES[monthIndex]}</h1>
            <button className="arrow-ghost" onClick={() => shiftMonth(1)} title="下个月">
              <ChevronRight size={20} />
            </button>

            {editingNote ? (
              <input
                className="month-note-input"
                autoFocus
                maxLength={24}
                defaultValue={currentNote}
                onBlur={(e) => {
                  setEditingNote(false);
                  p.onUpdateMonthNote(mk, e.target.value.trim());
                }}
                onKeyDown={(e) => e.key === 'Enter' && (e.target as HTMLInputElement).blur()}
              />
            ) : (
              <button
                className="month-note-btn"
                onClick={() => setEditingNote(true)}
                title="点击修改本月寄语"
              >
                {currentNote}
              </button>
            )}
          </div>
          <span className="board-year-tag">{year} · 共 {daysInMonth} 天</span>
        </div>

        {/* Weekday header */}
        <div className="board-weekdays">
          {WEEKDAYS.map((w) => (
            <span key={w}>{w}</span>
          ))}
        </div>

        {/* 7-column big table with hand-drawn pencil SVG lines */}
        <div className="board-grid-box" style={{ ['--rows' as string]: rows }}>
          <svg
            className="board-pencil-grid"
            viewBox={`-2 -2 ${gridLines.W + 4} ${gridLines.H + 4}`}
            preserveAspectRatio="none"
            aria-hidden
          >
            {gridLines.lines.map((d, i) => (
              <path key={i} d={d} fill="none" stroke="rgba(85, 80, 72, 0.16)" strokeWidth="1.2" strokeLinecap="round" />
            ))}
          </svg>

          <div className="board-cells">
            {Array.from({ length: totalCells }, (_, i) => {
              const dayNum = i - firstDow + 1;
              if (dayNum < 1 || dayNum > daysInMonth) {
                return <div key={i} className="b-cell empty" />;
              }
              const dk = formatDateKey(new Date(year, monthIndex, dayNum));
              const info = getLunarDayInfo(dk);
              const entry = entries[dk];
              const content = resolveContent(info, entry);
              const seed = hashString(dk);
              const rand = seededRandom(seed);
              const heyteaArt = HEYTEA_ART_MAP[content.illu];
              const illu = heyteaArt ? null : buildIllustration(content.illu, seed);
              const isToday = dk === todayKey;
              const isSelected = dk === p.selectedDate;
              const isTorn = Boolean(entry?.tornAt);

              return (
                <button
                  key={dk}
                  className={`b-cell ${isToday ? 'is-today' : ''} ${isSelected ? 'is-selected' : ''}`}
                  onClick={() => p.onSelectDay(dk)}
                >
                  {/* Soft mood color blush if present */}
                  {entry?.moodDabs[0] && (
                    <span
                      className="cell-blush"
                      style={{ background: entry.moodDabs[0].color }}
                      aria-hidden
                    />
                  )}

                  {/* Torn corner indicator */}
                  {isTorn && <span className="cell-torn" title="已撕入纸堆" />}

                  <div className="cell-top">
                    <span
                      className="cell-day"
                      style={{ transform: `rotate(${(rand() - 0.5) * 6}deg)` }}
                    >
                      {dayNum}
                    </span>
                    <span className={`cell-lunar ${info.solarTerm ? 'is-term' : ''}`}>
                      {info.solarTerm || info.lunarDayText}
                    </span>
                  </div>

                  <div className="cell-mid">
                    {entry?.showCustomPoster && entry.customPosterDataUrl ? (
                      <img className="cell-poster" src={entry.customPosterDataUrl} alt="" />
                    ) : heyteaArt ? (
                      <img className="cell-heytea-art" src={heyteaArt.src} alt={heyteaArt.label} loading="lazy" />
                    ) : (
                      illu && (
                        <svg className="cell-illu" viewBox="0 0 100 100" aria-hidden>
                          {illu.blobs.map((b, bi) => (
                            <path key={bi} d={b.d} fill={b.color} />
                          ))}
                          {illu.strokes.map((s, si) => (
                            <path
                              key={si}
                              d={s.d}
                              fill="none"
                              stroke={INK}
                              strokeWidth={s.w * 1.15}
                              strokeLinecap="round"
                              strokeLinejoin="round"
                            />
                          ))}
                        </svg>
                      )
                    )}
                  </div>

                  <div className="cell-title">{content.title}</div>
                </button>
              );
            })}
          </div>
        </div>
      </main>
    </div>
  );
}
