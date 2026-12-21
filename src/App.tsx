import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowLeft,
  Award,
  BookOpen,
  Check,
  Download,
  Droplet,
  Layers,
  Maximize2,
  Monitor,
  MoreHorizontal,
  Pencil,
  Pin,
  Scissors,
  ScrollText,
  Shapes,
  Sparkles,
  Trash2,
  Undo2,
  Volume2,
  VolumeX,
  Wand2,
} from 'lucide-react';
import Paper, { type Field, type Mode } from './components/Paper';
import MonthBoard from './components/MonthBoard';
import YearOverview from './components/YearOverview';
import ShredderModal from './components/ShredderModal';
import RewardsSheet from './components/RewardsSheet';
import { MoodSheet } from './components/MoodSheet';
import { SlipsSheet } from './components/SlipsSheet';
import { AISheet, BackupSheet, ExportSheet, IlluSheet, PileSheet } from './components/Sheets';
import type { MoodAiResult } from './utils/moodAi';
import {
  drawFortuneSlip,
  loadCollectedSlips,
  saveCollectedSlips,
  type CollectedSlip,
  type FortuneSlipDef,
} from './content/fortuneSlips';
import { ACCENT_COLORS, type DayEntry, type DoodleStroke, type PlacedStamp } from './types';
import { addDays, getLunarDayInfo, getTodayKey, parseDateKey } from './utils/lunar';
import { resolveContent } from './content/phrases';
import { HEYTEA_ART_IDS } from './content/heyteaArt';
import {
  REWARD_STAMPS,
  SHREDDER_UNLOCK_AT,
  getNewlyUnlockedMilestone,
  getTotalTornCount,
} from './content/rewards';
import { loadAllEntries, loadMonthNotes, saveEntries, saveMonthNotes } from './utils/storage';
import { INK } from './utils/layout';
import { MONTH_NAMES } from './content/months';
import { isSoundEnabled, playFlipSound, setSoundEnabled } from './utils/sound';

type ViewLevel = 'day' | 'month' | 'year';
type SheetName = 'pile' | 'illu' | 'ai' | 'mood' | 'slips' | 'export' | 'backup' | 'rewards' | 'shredder' | null;
const blank = (dateKey: string): DayEntry => ({ dateKey, moodDabs: [], doodleStrokes: [], updatedAt: 0 });

export default function App() {
  const [entries, setEntries] = useState<Record<string, DayEntry>>({});
  const [monthNotes, setMonthNotes] = useState<Record<string, string>>(() => loadMonthNotes());
  const [date, setDate] = useState(getTodayKey());
  const [view, setView] = useState<ViewLevel>('day');
  const [boardYM, setBoardYM] = useState(() => {
    const dt = parseDateKey(getTodayKey());
    return { year: dt.getFullYear(), monthIndex: dt.getMonth() };
  });

  const [flipped, setFlipped] = useState(false);
  const [soundOn, setSoundOn] = useState(() => isSoundEnabled());
  const [mode, setMode] = useState<Mode>('none');
  const [editing, setEditing] = useState<Field | null>(null);
  const [sheet, setSheet] = useState<SheetName>(null);
  const [moreOpen, setMoreOpen] = useState(false);
  const [collectedSlips, setCollectedSlips] = useState<CollectedSlip[]>(() => loadCollectedSlips());
  const [peekingSlip, setPeekingSlip] = useState<{ slip: FortuneSlipDef; dateKey: string } | null>(null);
  const [revealedSlip, setRevealedSlip] = useState<{ slip: FortuneSlipDef; dateKey: string } | null>(null);
  const isWidgetMode = useMemo(() => window.location.search.includes('widget=1'), []);
  const [desktopState, setDesktopState] = useState({ widgetMode: isWidgetMode, alwaysOnTop: false, autoLaunch: false });

  useEffect(() => {
    document.documentElement.classList.toggle('is-widget-root', isWidgetMode);
    if (!window.clumsyDesktop) return;
    window.clumsyDesktop.getState().then(setDesktopState).catch(() => {});
    return window.clumsyDesktop.onStateChange(setDesktopState);
  }, [isWidgetMode]);
  const [moodColor, setMoodColor] = useState(ACCENT_COLORS[0].softHex);
  const [doodleColor, setDoodleColor] = useState(INK);
  const [activeStampId, setActiveStampId] = useState<string>('stamp_slow');
  const [msg, setMsg] = useState('');
  const tearTimestamps = useRef<number[]>([]);

  useEffect(() => {
    loadAllEntries().then((list) => setEntries(Object.fromEntries(list.map((e) => [e.dateKey, e]))));
  }, []);

  const toast = useCallback((s: string) => {
    setMsg(s);
    setTimeout(() => setMsg(''), 2600);
  }, []);

  // Late-night gentle whisper easter egg (23:00 - 04:00)
  useEffect(() => {
    const h = new Date().getHours();
    if (h >= 23 || h < 4) {
      const t = setTimeout(() => toast('夜深了，月亮还没睡，你也早点休息'), 900);
      return () => clearTimeout(t);
    }
  }, [toast]);

  const upd = useCallback((dk: string, fn: (e: DayEntry) => DayEntry) => {
    setEntries((prev) => {
      const next = { ...fn(prev[dk] ?? blank(dk)), updatedAt: Date.now() };
      saveEntries([next]);
      return { ...prev, [dk]: next };
    });
  }, []);

  const updateMonthNote = useCallback((mk: string, value: string) => {
    setMonthNotes((prev) => {
      const next = { ...prev };
      if (value) next[mk] = value;
      else delete next[mk];
      saveMonthNotes(next);
      return next;
    });
  }, []);

  const info = useMemo(() => getLunarDayInfo(date), [date]);
  const nextInfo = useMemo(() => getLunarDayInfo(addDays(date, 1)), [date]);
  const entry = entries[date];
  const content = resolveContent(info, entry);

  const openDay = useCallback((k: string) => {
    const dt = parseDateKey(k);
    setDate(k);
    setBoardYM({ year: dt.getFullYear(), monthIndex: dt.getMonth() });
    setView('day');
    setFlipped(false);
    setMode('none');
    setEditing(null);
    setSheet(null);
  }, []);

  const backToMonth = useCallback(() => {
    const dt = parseDateKey(date);
    setBoardYM({ year: dt.getFullYear(), monthIndex: dt.getMonth() });
    setFlipped(false);
    setMode('none');
    setEditing(null);
    setSheet(null);
    setView('month');
  }, [date]);

  const toggleFlip = useCallback(() => {
    setMode('none');
    setEditing(null);
    playFlipSound();
    setFlipped((f) => !f);
  }, []);

  const toggleSound = useCallback(() => {
    setSoundOn((prev) => {
      const next = !prev;
      setSoundEnabled(next);
      toast(next ? '已开启纸张音效' : '已静音');
      return next;
    });
  }, [toast]);

  useEffect(() => {
    const h = (e: KeyboardEvent) => {
      if (editing || (e.target as HTMLElement).tagName === 'INPUT' || (e.target as HTMLElement).tagName === 'TEXTAREA') {
        return;
      }
      if (e.key === 'Escape') {
        if (sheet) setSheet(null);
        else if (flipped) toggleFlip();
        else if (mode !== 'none') setMode('none');
        else if (view === 'day') backToMonth();
        else if (view === 'month') setView('year');
        return;
      }
      if (sheet) return;
      if (view === 'day' && !flipped) {
        if (e.key === 'ArrowLeft') openDay(addDays(date, -1));
        if (e.key === 'ArrowRight') openDay(addDays(date, 1));
      } else if (view === 'month') {
        if (e.key === 'ArrowLeft') {
          const dt = new Date(boardYM.year, boardYM.monthIndex - 1, 1);
          setBoardYM({ year: dt.getFullYear(), monthIndex: dt.getMonth() });
        }
        if (e.key === 'ArrowRight') {
          const dt = new Date(boardYM.year, boardYM.monthIndex + 1, 1);
          setBoardYM({ year: dt.getFullYear(), monthIndex: dt.getMonth() });
        }
      }
    };
    window.addEventListener('keydown', h);
    return () => window.removeEventListener('keydown', h);
  }, [editing, sheet, flipped, mode, view, date, boardYM, openDay, backToMonth, toggleFlip]);

  const tornCount = getTotalTornCount(entries);
  const shredderUnlocked = tornCount >= SHREDDER_UNLOCK_AT;
  const unlockedStamps = REWARD_STAMPS.filter((s) => tornCount >= s.unlockAt);
  const dabColors = [...new Set((entry?.moodDabs ?? []).map((d) => d.color))];

  const addDab = (x: number, y: number) => {
    if (!dabColors.includes(moodColor) && dabColors.length >= 2) return toast('一页最多两种颜色');
    upd(date, (e) => ({
      ...e,
      moodDabs: [
        ...e.moodDabs,
        { id: String(Date.now()), x, y, color: moodColor, radius: 12 + Math.random() * 14, seed: Math.floor(Math.random() * 1e6) },
      ],
    }));
  };

  const handleTearPage = () => {
    const prevCount = tornCount;
    const alreadyTorn = Boolean(entries[date]?.tornAt || entries[date]?.shreddedAt);
    const nextCount = alreadyTorn ? prevCount : prevCount + 1;

    upd(date, (e) => ({ ...e, tornAt: Date.now() }));
    setFlipped(false);
    setDate(addDays(date, 1));

    // Reveal peeking Paper-Seam Fortune Slip after tearing
    const drawn = drawFortuneSlip(date, Date.now());
    setPeekingSlip({ slip: drawn, dateKey: date });

    // Check milestone unlock celebration
    const milestone = getNewlyUnlockedMilestone(prevCount, nextCount);
    if (milestone) {
      toast(milestone);
      return;
    }

    // Fast-tearing easter egg: 3 tears within 6 seconds
    const now = Date.now();
    tearTimestamps.current = [...tearTimestamps.current.filter((t) => now - t < 6000), now];
    if (tearTimestamps.current.length >= 3) {
      tearTimestamps.current = [];
      toast('手速太快啦，慢一点过日子');
    }
  };

  const handleShredComplete = () => {
    const prevCount = tornCount;
    const alreadyCounted = Boolean(entries[date]?.tornAt || entries[date]?.shreddedAt);
    const nextCount = alreadyCounted ? prevCount : prevCount + 1;

    upd(date, (e) => ({ ...e, shreddedAt: Date.now(), tornAt: undefined }));
    setSheet(null);
    setFlipped(false);
    setDate(addDays(date, 1));

    const milestone = getNewlyUnlockedMilestone(prevCount, nextCount);
    toast(milestone || '烦恼已碎成纸条，翻篇进入明天');
  };

  const pullPeekingSlip = () => {
    if (!peekingSlip) return;
    playFlipSound();
    const item = peekingSlip;
    setPeekingSlip(null);
    setRevealedSlip(item);
    setCollectedSlips((prev) => {
      const next = [...prev, { slipId: item.slip.id, dateKey: item.dateKey, drawnAt: Date.now() }];
      saveCollectedSlips(next);
      return next;
    });
  };

  const tool = (m: Mode) => {
    if (flipped) setFlipped(false);
    setEditing(null);
    setMode(mode === m ? 'none' : m);
  };

  return (
    <div className={`app view-${view} ${isWidgetMode ? 'is-widget' : ''}`}>
      {!isWidgetMode && <div className="desk-sunlight" aria-hidden />}

      {view === 'month' && (
        <MonthBoard
          year={boardYM.year}
          monthIndex={boardYM.monthIndex}
          selectedDate={date}
          entries={entries}
          monthNotes={monthNotes}
          onChangeMonth={(y, m) => setBoardYM({ year: y, monthIndex: m })}
          onSelectDay={openDay}
          onOpenYear={() => setView('year')}
          onUpdateMonthNote={updateMonthNote}
          toast={toast}
        />
      )}

      {view === 'year' && (
        <YearOverview
          year={boardYM.year}
          currentMonthIndex={boardYM.monthIndex}
          entries={entries}
          monthNotes={monthNotes}
          onChangeYear={(y) => setBoardYM((prev) => ({ ...prev, year: y }))}
          onPickMonth={(mi) => {
            setBoardYM((prev) => ({ ...prev, monthIndex: mi }));
            setView('month');
          }}
          onBackToday={() => openDay(getTodayKey())}
        />
      )}

      {view === 'day' && (
        <>
          {!isWidgetMode && (
            <button className="back-pill" onClick={backToMonth} title="退回到本月大表格（Esc）">
              <ArrowLeft size={16} />
              <span>{MONTH_NAMES[info.month - 1]}大表</span>
            </button>
          )}

          <div className="desk-calendar">
            <div className={`desk-bar ${isWidgetMode ? 'is-draggable' : ''}`}>
              <span className="brass-rivet" aria-hidden />
              <span className="desk-bar-grain" aria-hidden />
              {isWidgetMode && (
                <div className="widget-bar-controls">
                  <button
                    className={desktopState.alwaysOnTop ? 'on' : ''}
                    title={desktopState.alwaysOnTop ? '取消置顶' : '置顶在桌面最前'}
                    onClick={() => window.clumsyDesktop?.setAlwaysOnTop(!desktopState.alwaysOnTop)}
                  >
                    <Pin size={13} />
                  </button>
                  <button
                    title="展开完整日历窗口"
                    onClick={() => window.clumsyDesktop?.setWidgetMode(false)}
                  >
                    <Maximize2 size={13} />
                  </button>
                </div>
              )}
              <span className="brass-rivet" aria-hidden />
            </div>

            <div className="stage">
              <div className="paper-stack-layer l3" aria-hidden />
              <div className="paper-stack-layer l2" aria-hidden />

              <Paper
                info={nextInfo}
                content={resolveContent(nextInfo, entries[nextInfo.dateKey])}
                entry={entries[nextInfo.dateKey]}
              />
              <Paper
                key={date}
                interactive
                flipped={flipped}
                info={info}
                content={content}
                entry={entry}
                mode={mode}
                moodColor={moodColor}
                doodleColor={doodleColor}
                activeStampId={activeStampId}
                editing={editing}
                onFlip={toggleFlip}
                onEdit={(f) => setEditing(f)}
                onEditDone={(f, v) => {
                  setEditing(null);
                  upd(date, (e) =>
                    f === 'title' ? { ...e, title: v || undefined } : f === 'sub1' ? { ...e, subtitle1: v } : { ...e, subtitle2: v },
                  );
                }}
                onCycleIllu={() =>
                  upd(date, (e) => {
                    const i = HEYTEA_ART_IDS.indexOf(content.illu);
                    return { ...e, illustrationId: HEYTEA_ART_IDS[(i + 1) % HEYTEA_ART_IDS.length] };
                  })
                }
                onDab={addDab}
                onStroke={(s: DoodleStroke) => upd(date, (e) => ({ ...e, doodleStrokes: [...e.doodleStrokes, s] }))}
                onPlaceStamp={(st: PlacedStamp) =>
                  upd(date, (e) => ({ ...e, placedStamps: [...(e.placedStamps ?? []), st] }))
                }
                onDiaryChange={(diary) => upd(date, (e) => ({ ...e, diary }))}
                onTodosChange={(todos) => upd(date, (e) => ({ ...e, todos }))}
                onTear={handleTearPage}
              />
            </div>

            {peekingSlip && !flipped && (
              <button
                className={`paper-seam-slip tier-${peekingSlip.slip.tier}`}
                onClick={pullPeekingSlip}
                title="拉出纸缝里的盲盒小签"
              >
                <span className="seam-slip-seal">{peekingSlip.slip.seal}</span>
                <span className="seam-slip-hint">
                  {peekingSlip.slip.tier === 'rare' ? '✦ 纸缝露出稀有金边签 · 轻拉抽出' : '纸缝露出一张小签 · 轻拉抽出'}
                </span>
              </button>
            )}
          </div>

          <div className="subbar">
            {mode === 'mood' && (
              <>
                {ACCENT_COLORS.map((c) => (
                  <button
                    key={c.key}
                    className={`sw ${moodColor === c.softHex ? 'on' : ''}`}
                    style={{ background: c.softHex }}
                    onClick={() => setMoodColor(c.softHex)}
                    title={c.label}
                  />
                ))}
                <button className="ic" onClick={() => upd(date, (e) => ({ ...e, moodDabs: e.moodDabs.slice(0, -1) }))}>
                  <Undo2 size={18} />
                </button>
                <button className="ic" onClick={() => setMode('none')}>
                  <Check size={18} />
                </button>
              </>
            )}
            {mode === 'doodle' && (
              <>
                {[INK, ...ACCENT_COLORS.slice(0, 3).map((c) => c.hex)].map((c) => (
                  <button
                    key={c}
                    className={`sw ${doodleColor === c ? 'on' : ''}`}
                    style={{ background: c }}
                    onClick={() => setDoodleColor(c)}
                  />
                ))}
                <button className="ic" onClick={() => upd(date, (e) => ({ ...e, doodleStrokes: e.doodleStrokes.slice(0, -1) }))}>
                  <Undo2 size={18} />
                </button>
                <button className="ic" onClick={() => upd(date, (e) => ({ ...e, doodleStrokes: [] }))}>
                  <Trash2 size={18} />
                </button>
                <button className="ic" onClick={() => setMode('none')}>
                  <Check size={18} />
                </button>
              </>
            )}
            {mode === 'stamp' && (
              <>
                {unlockedStamps.map((s) => (
                  <button
                    key={s.id}
                    className={`stamp-pill ${activeStampId === s.id ? 'on' : ''}`}
                    style={{ color: s.color, borderColor: s.color }}
                    onClick={() => setActiveStampId(s.id)}
                  >
                    {s.name}
                  </button>
                ))}
                <button
                  className="ic"
                  title="撤销上一个印章"
                  onClick={() => upd(date, (e) => ({ ...e, placedStamps: (e.placedStamps ?? []).slice(0, -1) }))}
                >
                  <Undo2 size={18} />
                </button>
                <button className="ic" onClick={() => setMode('none')}>
                  <Check size={18} />
                </button>
              </>
            )}
          </div>

          <div className="dock-wrap">
            {moreOpen && (
              <>
                <div className="more-backdrop" onClick={() => setMoreOpen(false)} />
                <div className="more-popover" role="menu">
                  <button
                    className="more-item"
                    onClick={() => {
                      setMoreOpen(false);
                      setSheet('pile');
                    }}
                  >
                    <Layers size={16} />
                    <span>纸堆卡片墙</span>
                    {tornCount > 0 && <em>{tornCount}</em>}
                  </button>
                  <button
                    className="more-item"
                    onClick={() => {
                      setMoreOpen(false);
                      setSheet('slips');
                    }}
                  >
                    <ScrollText size={16} />
                    <span>盲盒签簿</span>
                    {collectedSlips.length > 0 && <em>{collectedSlips.length}</em>}
                  </button>
                  {shredderUnlocked && (
                    <button
                      className="more-item"
                      onClick={() => {
                        setMoreOpen(false);
                        setSheet('shredder');
                      }}
                    >
                      <Scissors size={16} />
                      <span>桌面碎纸机</span>
                    </button>
                  )}
                  <button
                    className={`more-item ${mode === 'mood' ? 'is-on' : ''}`}
                    onClick={() => {
                      setMoreOpen(false);
                      tool('mood');
                    }}
                  >
                    <Droplet size={16} />
                    <span>情绪晕染色</span>
                  </button>
                  <button
                    className={`more-item ${mode === 'doodle' ? 'is-on' : ''}`}
                    onClick={() => {
                      setMoreOpen(false);
                      tool('doodle');
                    }}
                  >
                    <Pencil size={16} />
                    <span>自由涂鸦</span>
                  </button>
                  <button
                    className="more-item"
                    onClick={() => {
                      setMoreOpen(false);
                      setSheet('ai');
                    }}
                  >
                    <Wand2 size={16} />
                    <span>AI 生图母版</span>
                  </button>
                  <button
                    className="more-item"
                    onClick={() => {
                      setMoreOpen(false);
                      setSheet('backup');
                    }}
                  >
                    <BookOpen size={16} />
                    <span>备份与换设备</span>
                  </button>
                  <button className="more-item" onClick={toggleSound}>
                    {soundOn ? <Volume2 size={16} /> : <VolumeX size={16} />}
                    <span>音效：{soundOn ? '已开启' : '已静音'}</span>
                  </button>
                  {window.clumsyDesktop?.isDesktop && (
                    <>
                      <div className="more-sep" />
                      <button
                        className="more-item"
                        onClick={() => {
                          setMoreOpen(false);
                          window.clumsyDesktop?.setWidgetMode(!desktopState.widgetMode);
                        }}
                      >
                        <Monitor size={16} />
                        <span>桌面贴片模式</span>
                      </button>
                      <button
                        className={`more-item ${desktopState.alwaysOnTop ? 'is-on' : ''}`}
                        onClick={() => window.clumsyDesktop?.setAlwaysOnTop(!desktopState.alwaysOnTop)}
                      >
                        <Pin size={16} />
                        <span>窗口置顶：{desktopState.alwaysOnTop ? '开' : '关'}</span>
                      </button>
                    </>
                  )}
                </div>
              </>
            )}

            {!isWidgetMode && (
              <nav className="toolbar toolbar-slim">
              <button
                className="dock-mood-btn"
                onClick={() => {
                  setMoreOpen(false);
                  setSheet('mood');
                }}
                title="说句今天的心情，AI 写一页"
              >
                <Sparkles size={16} />
                <span>情绪签</span>
              </button>
              <button
                onClick={() => {
                  setMoreOpen(false);
                  setSheet('illu');
                }}
                title="从 400 张图库选画"
              >
                <Shapes size={19} />
              </button>
              <button
                className={mode === 'stamp' ? 'on' : ''}
                onClick={() => {
                  setMoreOpen(false);
                  setSheet('rewards');
                }}
                title="手工印章盒与彩蛋"
              >
                <Award size={19} />
                {unlockedStamps.length > 0 && <sup>{unlockedStamps.length}</sup>}
              </button>
              <button
                onClick={() => {
                  setMoreOpen(false);
                  setSheet('export');
                }}
                title="导出图片"
              >
                <Download size={19} />
              </button>
              <button
                className={moreOpen || mode === 'mood' || mode === 'doodle' ? 'on' : ''}
                onClick={() => setMoreOpen((v) => !v)}
                title="更多工具"
                aria-label="更多工具"
              >
                <MoreHorizontal size={19} />
              </button>
            </nav>
            )}
          </div>
        </>
      )}

      {sheet === 'pile' && <PileSheet entries={entries} onPick={openDay} onClose={() => setSheet(null)} />}
      {sheet === 'slips' && <SlipsSheet collected={collectedSlips} onClose={() => setSheet(null)} />}
      {revealedSlip && (
        <div className="slip-reveal-wrap" onPointerDown={(e) => e.target === e.currentTarget && setRevealedSlip(null)}>
          <div className={`slip-reveal-card tier-${revealedSlip.slip.tier}`}>
            <div className="slip-reveal-edge" aria-hidden />
            <div className="slip-reveal-top">
              <span className="slip-badge">{revealedSlip.slip.badge}</span>
              <span className="slip-seal">{revealedSlip.slip.seal}</span>
            </div>
            <h3 className="slip-reveal-headline">{revealedSlip.slip.headline}</h3>
            <p className="slip-reveal-body">{revealedSlip.slip.body}</p>
            <div className="slip-reveal-foot">
              <span>{revealedSlip.dateKey} · 纸缝签</span>
              <button className="btn on" onClick={() => setRevealedSlip(null)}>
                收入盲盒签簿
              </button>
            </div>
          </div>
        </div>
      )}
      {sheet === 'rewards' && (
        <RewardsSheet
          tornCount={tornCount}
          activeStampId={mode === 'stamp' ? activeStampId : null}
          onSelectStamp={(id) => {
            setActiveStampId(id);
            setFlipped(false);
            setMode('stamp');
            setSheet(null);
            toast('轻点白纸任意位置盖下印章');
          }}
          onOpenShredder={() => setSheet('shredder')}
          onClose={() => setSheet(null)}
        />
      )}
      {sheet === 'shredder' && (
        <ShredderModal
          info={info}
          content={content}
          onShredComplete={handleShredComplete}
          onClose={() => setSheet(null)}
        />
      )}
      {sheet === 'illu' && (
        <IlluSheet
          current={content.illu}
          onPick={(id) => {
            upd(date, (e) => ({ ...e, illustrationId: id, showCustomPoster: false }));
            setSheet(null);
          }}
          onClose={() => setSheet(null)}
        />
      )}
      {sheet === 'mood' && (
        <MoodSheet
          dateKey={date}
          toast={toast}
          onClose={() => setSheet(null)}
          onApply={(targetDateKey: string, res: MoodAiResult, openExport?: boolean) => {
            upd(targetDateKey, (e) => ({
              ...e,
              title: res.title,
              subtitle1: res.sub1,
              subtitle2: res.sub2,
              illustrationId: res.artId,
              showCustomPoster: false,
            }));
            setDate(targetDateKey);
            setFlipped(false);
            setSheet(openExport ? 'export' : null);
            toast(openExport ? '已生成专属页，可切换分享版导出' : '已贴到这一页');
          }}
        />
      )}
      {sheet === 'ai' && (
        <AISheet
          dateKey={date}
          entry={entry}
          toast={toast}
          onClose={() => setSheet(null)}
          onPoster={(url, show) => upd(date, (e) => ({ ...e, customPosterDataUrl: url, showCustomPoster: show }))}
        />
      )}
      {sheet === 'export' && <ExportSheet dateKey={date} entry={entry} toast={toast} onClose={() => setSheet(null)} />}
      {sheet === 'backup' && (
        <BackupSheet
          entries={entries}
          monthNotes={monthNotes}
          toast={toast}
          onClose={() => setSheet(null)}
          onImport={({ entries: list, monthNotes: importedNotes }) => {
            saveEntries(list);
            setEntries((prev) => ({ ...prev, ...Object.fromEntries(list.map((e) => [e.dateKey, e])) }));
            if (Object.keys(importedNotes).length) {
              setMonthNotes((prev) => {
                const merged = { ...prev, ...importedNotes };
                saveMonthNotes(merged);
                return merged;
              });
            }
          }}
        />
      )}
      {msg && <div className="toast">{msg}</div>}
    </div>
  );
}
