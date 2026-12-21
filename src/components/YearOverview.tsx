import { ChevronLeft, ChevronRight, RotateCcw } from 'lucide-react';
import type { DayEntry } from '../types';
import { formatDateKey, getTodayKey } from '../utils/lunar';
import { hasRecord } from '../content/phrases';
import { DEFAULT_MONTH_NOTES, MONTH_NAMES, monthKey } from '../content/months';

interface YearOverviewProps {
  year: number;
  currentMonthIndex: number;
  entries: Record<string, DayEntry>;
  monthNotes: Record<string, string>;
  onChangeYear: (year: number) => void;
  onPickMonth: (monthIndex: number) => void;
  onBackToday: () => void;
}

export default function YearOverview(p: YearOverviewProps) {
  const { year, currentMonthIndex, entries, monthNotes } = p;
  const todayKey = getTodayKey();

  return (
    <div className="year-wrap">
      <header className="year-nav">
        <div className="year-ctl">
          <button onClick={() => p.onChangeYear(year - 1)} title="上一年">
            <ChevronLeft size={18} />
          </button>
          <h1 className="year-big">{year} 年 · 十二月</h1>
          <button onClick={() => p.onChangeYear(year + 1)} title="下一年">
            <ChevronRight size={18} />
          </button>
        </div>

        <button className="act-btn" onClick={p.onBackToday}>
          <RotateCcw size={15} />
          <span>回到今天</span>
        </button>
      </header>

      <div className="year-grid">
        {MONTH_NAMES.map((name, mi) => {
          const first = new Date(year, mi, 1).getDay();
          const count = new Date(year, mi + 1, 0).getDate();
          const mk = monthKey(year, mi);
          const note = monthNotes[mk] ?? DEFAULT_MONTH_NOTES[mi];
          const cells: (number | null)[] = [
            ...Array(first).fill(null),
            ...Array.from({ length: count }, (_, i) => i + 1),
          ];

          return (
            <button
              key={name}
              className={`year-card ${mi === currentMonthIndex ? 'is-cur' : ''}`}
              onClick={() => p.onPickMonth(mi)}
            >
              <div className="paper-noise" />
              <div className="yc-head">
                <span className="yc-name">{name}</span>
                <span className="yc-note">{note}</span>
              </div>
              <div className="yc-days">
                {cells.map((d, ci) => {
                  if (d === null) return <i key={ci} />;
                  const dk = formatDateKey(new Date(year, mi, d));
                  const entry = entries[dk];
                  const isToday = dk === todayKey;
                  const recorded = hasRecord(entry) || Boolean(entry?.tornAt);
                  const moodColor = entry?.moodDabs[0]?.color;
                  return (
                    <span
                      key={ci}
                      className={`yc-d ${isToday ? 'is-today' : ''} ${recorded ? 'has-rec' : ''}`}
                      style={moodColor ? { background: moodColor } : undefined}
                    >
                      {d}
                    </span>
                  );
                })}
              </div>
            </button>
          );
        })}
      </div>
    </div>
  );
}
