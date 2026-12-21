import { useMemo, useRef, useState } from 'react';
import type { DayEntry, DoodleStroke, LunarDayInfo, PlacedStamp, TodoItem } from '../types';
import type { ResolvedContent } from '../content/phrases';
import { HEYTEA_ART_MAP } from '../content/heyteaArt';
import { REWARD_STAMP_MAP, renderStampSvgPaths } from '../content/rewards';
import { buildIllustration, blobPath } from '../utils/shapes';
import { hashString, seededRandom } from '../utils/lunar';
import { INK, INK_SOFT, charParams } from '../utils/layout';
import { BASE_STROKE, buzz, infoLine } from '../utils/poster';
import { playDabSound, playPencilSound, playStampThumpSound, playTearSound, playTearStepSound } from '../utils/sound';
import PaperBack from './PaperBack';

export type Field = 'title' | 'sub1' | 'sub2';
export type Mode = 'none' | 'mood' | 'doodle' | 'stamp';

const VW = 1000;
const VH = (VW * 4) / 3;

const SEASON_SEAL: Record<LunarDayInfo['season'], string> = {
  spring: '春',
  summer: '夏',
  autumn: '秋',
  winter: '冬',
};

function MoonPhase({ lunarDay }: { lunarDay: number }) {
  const d = Math.max(1, Math.min(30, lunarDay));
  if (d <= 2 || d >= 29) {
    return (
      <svg className="moon-svg" viewBox="0 0 20 20" aria-label="新月">
        <circle cx="10" cy="10" r="6.8" fill="none" stroke="#9e9a92" strokeWidth="1.2" strokeDasharray="2 2" />
      </svg>
    );
  }
  if (d >= 14 && d <= 16) {
    return (
      <svg className="moon-svg" viewBox="0 0 20 20" aria-label="满月">
        <circle cx="10" cy="10" r="6.8" fill="#dfd29e" stroke="#8f8776" strokeWidth="1.1" />
      </svg>
    );
  }
  const waxing = d < 15;
  const phase = waxing ? d / 15 : (30 - d) / 15;
  const rx = Math.abs(1 - 2 * phase) * 6.8;
  const sweepInner = phase > 0.5 ? (waxing ? 0 : 1) : (waxing ? 1 : 0);
  const sweepOuter = waxing ? 1 : 0;
  const litPath = `M 10 3.2 A 6.8 6.8 0 0 ${sweepOuter} 10 16.8 A ${rx.toFixed(2)} 6.8 0 0 ${sweepInner} 10 3.2 Z`;

  return (
    <svg className="moon-svg" viewBox="0 0 20 20" aria-label={`农历${d}月相`}>
      <circle cx="10" cy="10" r="6.8" fill="none" stroke="#b6b1a6" strokeWidth="1.1" />
      <path d={litPath} fill="#dfd29e" />
    </svg>
  );
}

function ClumsyLine(props: {
  text: string;
  seed: number;
  color: string;
  field?: Field;
  className?: string;
}) {
  return (
    <div className={`hand-line ${props.className ?? ''}`} data-field={props.field} style={{ color: props.color }}>
      {[...props.text].map((ch, i) => {
        const p = charParams(props.seed, i);
        return (
          <span
            key={i}
            style={{
              marginRight: `${p.dx * 0.7}em`,
              transform: `translateY(${p.dy * 0.7}em) rotate(${p.rot * 0.65}deg) scale(${0.94 + (p.scale - 0.88) * 0.5})`,
            }}
          >
            {ch}
          </span>
        );
      })}
    </div>
  );
}

export function HandStampGraphic({ stampId }: { stampId: string }) {
  const def = REWARD_STAMP_MAP[stampId];
  if (!def) return null;
  const { frame, motif, accent } = renderStampSvgPaths(stampId);
  return (
    <svg viewBox="0 0 100 100" className="stamp-svg" aria-label={def.name}>
      <path d={frame} fill="none" stroke={def.color} strokeWidth="2.8" strokeLinecap="round" strokeLinejoin="round" />
      {accent && (
        <path
          d={accent}
          fill="none"
          stroke={def.secondaryColor ?? def.color}
          strokeWidth="1.4"
          strokeDasharray="3 2"
        />
      )}
      {motif.map((d, i) => (
        <path
          key={i}
          d={d}
          fill="none"
          stroke={def.color}
          strokeWidth="2.2"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      ))}
      <text
        x="50"
        y="76"
        textAnchor="middle"
        fill={def.color}
        fontSize={def.text.length >= 4 ? '13.5' : '15.5'}
        fontWeight="700"
        fontFamily="var(--font)"
      >
        {def.text}
      </text>
    </svg>
  );
}

interface PaperProps {
  info: LunarDayInfo;
  content: ResolvedContent;
  entry?: DayEntry;
  interactive?: boolean;
  flipped?: boolean;
  mode?: Mode;
  moodColor?: string;
  doodleColor?: string;
  activeStampId?: string;
  onTear?: () => void;
  onFlip?: () => void;
  onEdit?: (f: Field) => void;
  onCycleIllu?: () => void;
  onDab?: (x: number, y: number) => void;
  onStroke?: (s: DoodleStroke) => void;
  onPlaceStamp?: (stamp: PlacedStamp) => void;
  onDiaryChange?: (text: string) => void;
  onTodosChange?: (todos: TodoItem[]) => void;
  editing?: Field | null;
  onEditDone?: (f: Field, v: string) => void;
}

export default function Paper(p: PaperProps) {
  const { info, content, entry, interactive = false, flipped = false, mode = 'none' } = p;
  const seed = hashString(info.dateKey);
  const mirrored = seed % 10 < 3;
  const rootRef = useRef<HTMLDivElement>(null);
  const [draft, setDraft] = useState<DoodleStroke | null>(null);
  const [tear, setTear] = useState<{ dir: 'ltr' | 'rtl'; progress: number; detaching: boolean }>({
    dir: 'ltr',
    progress: 0,
    detaching: false,
  });

  const drag = useRef<{
    startX: number;
    startY: number;
    lastX: number;
    lastT: number;
    startProgress: number;
    moved: boolean;
    dir: 'ltr' | 'rtl' | null;
    lastSoundProg: number;
  } | null>(null);
  const draftRef = useRef<DoodleStroke | null>(null);
  const lastBlankTap = useRef<{ t: number; x: number; y: number } | null>(null);

  // Unique deterministic irregular jagged tear-line points across top of sheet (VW=1000)
  const tearPts = useMemo(() => {
    const r = seededRandom(seed ^ 0x517cc1b7);
    const steps = 34;
    const pts: [number, number][] = [];
    for (let i = 0; i <= steps; i++) {
      const x = (i / steps) * VW;
      // Irregular jagged hand-torn height (higher occasional fiber snags)
      const spike = r() > 0.78 ? (r() - 0.3) * 20 : (r() - 0.5) * 11;
      const y = Math.max(6, Math.min(34, 15 + spike));
      pts.push([x, y]);
    }
    return pts;
  }, [seed]);

  const heyteaArt = HEYTEA_ART_MAP[content.illu];
  const fallbackSvg = useMemo(
    () => (heyteaArt ? null : buildIllustration(content.illu, seed)),
    [heyteaArt, content.illu, seed],
  );
  const showPoster = entry?.showCustomPoster && entry.customPosterDataUrl;
  const hasBackContent = Boolean(entry?.diary?.trim() || (entry?.todos && entry.todos.length > 0));
  const sealChar = info.solarTerm ? info.solarTerm[0] : SEASON_SEAL[info.season];

  const titleChars = [...content.title];
  const titleSizeCqw =
    titleChars.length <= 2
      ? 21
      : titleChars.length === 3
        ? 18
        : titleChars.length === 4
          ? 14.2
          : titleChars.length === 5
            ? 11.5
            : 9.8;

  const rel = (e: React.PointerEvent) => {
    const r = rootRef.current!.getBoundingClientRect();
    return { x: (e.clientX - r.left) / r.width, y: (e.clientY - r.top) / r.height };
  };

  const onDown = (e: React.PointerEvent) => {
    if (!interactive || flipped || tear.detaching) return;
    if ((e.target as HTMLElement).closest('input,button,textarea')) return;
    rootRef.current!.setPointerCapture(e.pointerId);
    drag.current = {
      startX: e.clientX,
      startY: e.clientY,
      lastX: e.clientX,
      lastT: performance.now(),
      startProgress: tear.progress,
      moved: false,
      dir: tear.progress > 0.02 ? tear.dir : null,
      lastSoundProg: tear.progress,
    };
    if (mode === 'doodle') {
      const { x, y } = rel(e);
      const s: DoodleStroke = { id: String(Date.now()), color: p.doodleColor ?? INK, points: [{ x, y, w: 1 }] };
      draftRef.current = s;
      setDraft(s);
    }
  };

  const onMove = (e: React.PointerEvent) => {
    const d = drag.current;
    if (!d) return;
    const dx = e.clientX - d.startX;
    const dy = e.clientY - d.startY;
    if (Math.hypot(dx, dy) > 6) d.moved = true;

    if (mode === 'doodle' && draftRef.current) {
      const { x, y } = rel(e);
      const last = draftRef.current.points[draftRef.current.points.length - 1];
      const w = Math.min(2.4, Math.max(0.45, last.w + (Math.random() - 0.5) * 0.7));
      const s = { ...draftRef.current, points: [...draftRef.current.points, { x, y, w }] };
      draftRef.current = s;
      setDraft(s);
      return;
    }

    if (mode === 'none' && p.onTear && d.moved) {
      const rect = rootRef.current!.getBoundingClientRect();
      if (!d.dir) {
        d.dir = dx >= 0 ? 'ltr' : 'rtl';
      }
      // Advance tear progressively along chosen direction (horizontal + slight downward pull)
      const signedDx = d.dir === 'ltr' ? dx : -dx;
      const pull = Math.max(0, signedDx + Math.max(0, dy) * 0.35);
      const nextProg = Math.min(1, Math.max(d.startProgress, d.startProgress + pull / (rect.width * 0.82)));

      if (nextProg > tear.progress + 0.002) {
        // Real-time velocity-sensitive fiber rip audio every ~3% tear increment
        if (nextProg - d.lastSoundProg >= 0.032) {
          const now = performance.now();
          const dt = Math.max(12, now - d.lastT);
          const vel = Math.abs(e.clientX - d.lastX) / dt;
          playTearStepSound(vel * 1.4);
          d.lastSoundProg = nextProg;
        }
        d.lastX = e.clientX;
        d.lastT = performance.now();
        setTear({ dir: d.dir, progress: nextProg, detaching: false });
      }
    }
  };

  const onUp = (e: React.PointerEvent) => {
    const d = drag.current;
    drag.current = null;
    if (!d) return;

    if (mode === 'doodle') {
      if (draftRef.current && draftRef.current.points.length > 0) {
        const s = draftRef.current;
        if (s.points.length === 1) s.points.push({ ...s.points[0], x: s.points[0].x + 0.002 });
        playPencilSound();
        p.onStroke?.(s);
      }
      draftRef.current = null;
      setDraft(null);
      return;
    }
    if (mode === 'mood') {
      if (!d.moved) {
        const { x, y } = rel(e);
        playDabSound();
        p.onDab?.(x, y);
      }
      return;
    }
    if (mode === 'stamp') {
      if (!d.moved && p.activeStampId) {
        const { x, y } = rel(e);
        playStampThumpSound();
        buzz();
        p.onPlaceStamp?.({
          id: String(Date.now()),
          stampId: p.activeStampId,
          x,
          y,
          rot: (Math.random() - 0.5) * 14,
        });
      }
      return;
    }
    if (!d.moved) {
      const hit = document.elementFromPoint(e.clientX, e.clientY);
      const f = hit?.closest('[data-field]')?.getAttribute('data-field') as Field | null;
      if (f) {
        lastBlankTap.current = null;
        p.onEdit?.(f);
        return;
      }
      if (hit?.closest('[data-illu]')) {
        lastBlankTap.current = null;
        p.onCycleIllu?.();
        return;
      }
      // Blank-area double-click / double-tap flips to back side
      if (tear.progress < 0.05 && p.onFlip) {
        const now = performance.now();
        const prev = lastBlankTap.current;
        if (prev && now - prev.t < 360 && Math.hypot(e.clientX - prev.x, e.clientY - prev.y) < 32) {
          lastBlankTap.current = null;
          p.onFlip();
        } else {
          lastBlankTap.current = { t: now, x: e.clientX, y: e.clientY };
        }
      }
      return;
    }

    // Complete tear if dragged past 85%; otherwise stay half-torn!
    if (p.onTear && tear.progress >= 0.85) {
      setTear((prev) => ({ ...prev, progress: 1, detaching: true }));
      playTearSound();
      buzz();
      setTimeout(() => p.onTear?.(), 420);
    }
  };

  // Compute live jagged fissure path & clip-path for the currently torn portion
  const tornCount = Math.max(0, Math.round(tear.progress * (tearPts.length - 1)));
  const activePts = useMemo(() => {
    if (tornCount < 1) return [];
    if (tear.dir === 'ltr') return tearPts.slice(0, tornCount + 1);
    return tearPts.slice(tearPts.length - 1 - tornCount).reverse();
  }, [tearPts, tornCount, tear.dir]);

  const fissurePath = useMemo(() => {
    if (activePts.length < 2) return '';
    return activePts.map(([x, y], i) => `${i === 0 ? 'M' : 'L'}${x.toFixed(1)} ${y.toFixed(1)}`).join(' ');
  }, [activePts]);

  // Progressive physical droop & pivot from the still-attached top corner
  const shellStyle: React.CSSProperties = tear.detaching
    ? {
        transformOrigin: tear.dir === 'ltr' ? '96% 2%' : '4% 2%',
        transform: `translate(${tear.dir === 'ltr' ? 120 : -120}px, 280px) rotate(${tear.dir === 'ltr' ? -22 : 22}deg)`,
        opacity: 0,
        transition: 'transform 0.42s cubic-bezier(0.32, 0, 0.67, 0), opacity 0.4s ease-in',
      }
    : tear.progress > 0
      ? {
          transformOrigin: tear.dir === 'ltr' ? '98% 2%' : '2% 2%',
          transform: `translateY(${(tear.progress * 26).toFixed(1)}px) rotate(${((tear.dir === 'ltr' ? -1 : 1) * tear.progress * 9.5).toFixed(2)}deg)`,
          transition: drag.current ? 'none' : 'transform 0.28s cubic-bezier(0.22, 1, 0.36, 1)',
        }
      : {};

  const strokes = draft ? [...(entry?.doodleStrokes ?? []), draft] : entry?.doodleStrokes ?? [];
  const footerText = `${info.month}月${info.day}日 · ${infoLine(info)}`;

  return (
    <div
      ref={rootRef}
      className={`paper-shell ${interactive ? 'paper-live' : 'paper-under'} ${flipped ? 'is-flipped' : ''}`}
      style={interactive ? shellStyle : undefined}
      onPointerDown={onDown}
      onPointerMove={onMove}
      onPointerUp={onUp}
      onPointerCancel={onUp}
    >
      <div className="paper-flipper">
        {/* FRONT FACE */}
        <div className={`paper paper-face paper-front mode-${mode} ${mirrored ? 'is-mirrored' : ''}`}>
          <div className="paper-noise" />
          <div className="tear-perf" aria-hidden />

          {/* Live irregular jagged tear fissure SVG */}
          {fissurePath && (
            <svg className="tear-fissure-svg" viewBox={`0 0 ${VW} 48`} preserveAspectRatio="none" aria-hidden>
              <path d={fissurePath} fill="none" stroke="rgba(48, 40, 30, 0.42)" strokeWidth="4.5" strokeLinejoin="round" />
              <path
                d={fissurePath}
                fill="none"
                stroke="#f5f2ea"
                strokeWidth="2.2"
                strokeDasharray="6 3"
                transform="translate(0, 2.5)"
              />
            </svg>
          )}

          {/* Subtle half-torn hint pill when user paused mid-tear */}
          {interactive && !flipped && tear.progress > 0.08 && tear.progress < 0.85 && !tear.detaching && (
            <div className="tear-progress-hint">
              已撕开 {Math.round(tear.progress * 100)}% · 继续拉撕
            </div>
          )}

          {showPoster ? (
            <img className="poster-img" src={entry!.customPosterDataUrl} alt="" draggable={false} />
          ) : (
            <>
              {(entry?.moodDabs?.length ?? 0) > 0 && (
                <svg className="layer no-events" viewBox={`0 0 ${VW} ${VH}`}>
                  {(entry?.moodDabs ?? []).map((d) => (
                    <path key={d.id} d={blobPath(d.x * VW, d.y * VH, (d.radius / 420) * VW, d.seed)} fill={d.color} />
                  ))}
                </svg>
              )}

              {/* 1. Giant bold clumsy vertical main title */}
              <div
                className="heytea-vtitle"
                data-field="title"
                style={{ fontSize: `${titleSizeCqw}cqw` }}
              >
                {titleChars.map((ch, i) => {
                  const cp = charParams(seed + 19, i);
                  const sc = 0.94 + ((cp.scale - 0.88) / 0.26) * 0.1;
                  return (
                    <span
                      key={i}
                      style={{
                        transform: `translateX(${(cp.dx - 0.02) * 0.3}em) rotate(${cp.rot * 0.55}deg) scale(${sc.toFixed(3)})`,
                        WebkitTextStroke: `${(0.008 + cp.stroke * 0.01).toFixed(3)}em #1c1b19`,
                      }}
                    >
                      {ch}
                    </span>
                  );
                })}
              </div>

              {/* 2. Ultra-delicate supporting phrases + casual low-saturation marker dash */}
              <div className="heytea-subs">
                <ClumsyLine
                  text={content.sub1 || '写一句…'}
                  seed={seed + 3}
                  color={content.sub1 ? '#2c2a27' : '#c8c6c0'}
                  field="sub1"
                />
                {content.sub2 && (
                  <ClumsyLine text={content.sub2} seed={seed + 7} color="#2c2a27" field="sub2" />
                )}
                <svg className="heytea-dash" viewBox="0 0 110 14" aria-hidden>
                  <path
                    d="M4 8 Q 48 6, 104 7"
                    fill="none"
                    stroke={content.accentHex}
                    strokeWidth="5.2"
                    strokeLinecap="round"
                    opacity="0.88"
                  />
                </svg>
              </div>

              {/* 3. Fine-line watercolor illustration + micro-callout */}
              <div className="heytea-art-zone" data-illu="1" title="点击切换插画">
                {content.note && (
                  <div className="heytea-callout">
                    <span className="callout-text">{content.note}</span>
                    <svg className="callout-arrow" viewBox="0 0 36 32" aria-hidden>
                      <path
                        d="M26 4 C20 12, 22 22, 16 20 C12 18, 16 12, 18 16 C19 20, 12 25, 7 29"
                        fill="none"
                        stroke="#2c2a27"
                        strokeWidth="1.5"
                        strokeLinecap="round"
                      />
                    </svg>
                  </div>
                )}

                {heyteaArt ? (
                  <img
                    className="heytea-art-img"
                    src={heyteaArt.src}
                    alt={heyteaArt.label}
                    draggable={false}
                  />
                ) : (
                  fallbackSvg && (
                    <svg className="heytea-art-svg" viewBox="0 0 100 100">
                      {fallbackSvg.blobs.map((b, i) => (
                        <path key={i} d={b.d} fill={b.color} />
                      ))}
                      {fallbackSvg.strokes.map((s, i) => (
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
                  )
                )}
              </div>

              {/* Placed handmade reward rubber stamps */}
              {(entry?.placedStamps ?? []).map((st) => (
                <div
                  key={st.id}
                  className="placed-stamp"
                  style={{
                    left: `${st.x * 100}%`,
                    top: `${st.y * 100}%`,
                    transform: `translate(-50%, -50%) rotate(${st.rot.toFixed(1)}deg)`,
                  }}
                >
                  <HandStampGraphic stampId={st.stampId} />
                </div>
              ))}

              {/* 4. Bottom corner quiet date + moon phase + tiny hand-carved vermilion seal */}
              <div className="heytea-footer">
                <MoonPhase lunarDay={info.lunarDayNum} />
                <span className="heytea-footer-text" style={{ color: INK_SOFT }}>
                  {footerText}
                </span>
                <span className="heytea-seal" title={`${info.solarTerm || SEASON_SEAL[info.season]}印`}>
                  {sealChar}
                </span>
              </div>

              {/* Doodle strokes overlay */}
              <svg className="layer no-events" viewBox={`0 0 ${VW} ${VH}`}>
                {strokes.map((s) =>
                  s.points.slice(1).map((pt, i) => {
                    const a = s.points[i];
                    return (
                      <line
                        key={s.id + i}
                        x1={a.x * VW}
                        y1={a.y * VH}
                        x2={pt.x * VW}
                        y2={pt.y * VH}
                        stroke={s.color}
                        strokeWidth={BASE_STROKE * VW * pt.w}
                        strokeLinecap="round"
                      />
                    );
                  }),
                )}
              </svg>

              {/* Inline click-to-edit input */}
              {p.editing && interactive && (
                <input
                  className="field-input"
                  autoFocus
                  defaultValue={p.editing === 'title' ? content.title : p.editing === 'sub1' ? content.sub1 : content.sub2}
                  style={{
                    top: p.editing === 'title' ? '32%' : p.editing === 'sub1' ? '22%' : '28%',
                    left: p.editing === 'title' ? (mirrored ? '8%' : '42%') : mirrored ? '46%' : '8%',
                    width: p.editing === 'title' ? '50%' : '48%',
                    fontSize: `${p.editing === 'title' ? 6.5 : 4.2}cqw`,
                  }}
                  maxLength={p.editing === 'title' ? 6 : 12}
                  onBlur={(e) => p.onEditDone?.(p.editing!, e.target.value.trim())}
                  onKeyDown={(e) => e.key === 'Enter' && (e.target as HTMLInputElement).blur()}
                />
              )}
            </>
          )}

          {/* Passive subtle dot when back side has diary/todos (flip via double-click blank area) */}
          {interactive && hasBackContent && (
            <span className="back-note-dot" title="背面有今日小记（双击空白处翻面）" aria-hidden />
          )}
        </div>

        {/* BACK FACE */}
        {interactive && (
          <PaperBack
            info={info}
            entry={entry}
            onDiaryChange={(text) => p.onDiaryChange?.(text)}
            onTodosChange={(todos) => p.onTodosChange?.(todos)}
            onFlipBack={() => p.onFlip?.()}
          />
        )}
      </div>
    </div>
  );
}
