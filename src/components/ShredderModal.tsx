import { useState } from 'react';
import { Sheet } from './Sheets';
import type { LunarDayInfo } from '../types';
import type { ResolvedContent } from '../content/phrases';
import { HEYTEA_ART_MAP } from '../content/heyteaArt';
import { playShredderSound } from '../utils/sound';
import { buzz } from '../utils/poster';

interface ShredderModalProps {
  info: LunarDayInfo;
  content: ResolvedContent;
  onShredComplete: () => void;
  onClose: () => void;
}

const STRIPS = Array.from({ length: 14 }, (_, i) => i);

export default function ShredderModal(p: ShredderModalProps) {
  const [shredding, setShredding] = useState(false);
  const [done, setDone] = useState(false);
  const art = HEYTEA_ART_MAP[p.content.illu];

  const startShred = () => {
    if (shredding) return;
    setShredding(true);
    playShredderSound();
    buzz();
    setTimeout(() => {
      setDone(true);
    }, 1450);
    setTimeout(() => {
      p.onShredComplete();
    }, 1900);
  };

  return (
    <Sheet onClose={p.onClose} title="复古桌面碎纸机">
      <p className="muted" style={{ marginTop: 0 }}>
        把不想留下的烦恼日历页塞进去，咔嚓切成纸条，翻篇进入明天。
      </p>

      <div className={`shredder-stage ${shredding ? 'is-shredding' : ''} ${done ? 'is-done' : ''}`}>
        {/* Miniature paper feeding into the shredder slot */}
        <div className="shred-feed-mask">
          <div className="shred-mini-paper">
            <div className="shred-mini-date">
              {p.info.month}.{p.info.day}
            </div>
            <div className="shred-mini-title">{p.content.title}</div>
            {art && <img className="shred-mini-art" src={art.src} alt="" />}
          </div>
        </div>

        {/* Cream & wood retro desktop shredder body */}
        <div className="shredder-body">
          <div className="shredder-slot" />
          <div className="shredder-brand">CLUMSY · SHREDDER</div>
          <div className="shredder-led" />
        </div>

        {/* 14 vertical paper strips emerging from the bottom */}
        <div className="shred-strips" aria-hidden>
          {STRIPS.map((i) => (
            <span
              key={i}
              className="shred-strip"
              style={{
                animationDelay: `${(i % 4) * 55}ms`,
                transform: `rotate(${((i - 6.5) * 1.4).toFixed(1)}deg)`,
              }}
            />
          ))}
        </div>
      </div>

      <button className="btn big shred-go" onClick={startShred} disabled={shredding}>
        {done ? '烦恼已碎成纸条啦…' : shredding ? '咔嚓咔嚓粉碎中…' : `粉碎 ${p.info.month}月${p.info.day}日 这一页`}
      </button>
    </Sheet>
  );
}
