import { useMemo, useState } from 'react';
import { Sheet } from './Sheets';
import {
  FORTUNE_SLIPS,
  FORTUNE_SLIP_MAP,
  type CollectedSlip,
  type SlipTier,
} from '../content/fortuneSlips';

export function SlipsSheet(p: {
  collected: CollectedSlip[];
  onClose: () => void;
}) {
  const [filter, setFilter] = useState<'all' | SlipTier>('all');

  const uniqueCount = useMemo(() => new Set(p.collected.map((c) => c.slipId)).size, [p.collected]);
  const rareCount = useMemo(
    () => p.collected.filter((c) => FORTUNE_SLIP_MAP[c.slipId]?.tier === 'rare').length,
    [p.collected],
  );

  const items = useMemo(() => {
    return [...p.collected]
      .sort((a, b) => b.drawnAt - a.drawnAt)
      .filter((c) => {
        const def = FORTUNE_SLIP_MAP[c.slipId];
        if (!def) return false;
        if (filter !== 'all' && def.tier !== filter) return false;
        return true;
      });
  }, [p.collected, filter]);

  return (
    <Sheet onClose={p.onClose} title={`盲盒签簿（已收 ${uniqueCount}/${FORTUNE_SLIPS.length}）`}>
      <p className="muted" style={{ marginTop: 0 }}>
        每次撕完一页纸，纸缝里都会藏一张小签（70% 治愈宜忌 · 25% 微挑战 · 5% 稀有限定金边签{rareCount > 0 ? ` · 已抽中 ${rareCount} 张金签` : ''}）。
      </p>
      <div className="row tabs" style={{ marginBottom: 12 }}>
        {(
          [
            ['all', `全部 (${p.collected.length})`],
            ['common', '治愈签'],
            ['challenge', '微挑战'],
            ['rare', '稀有金边'],
          ] as const
        ).map(([k, label]) => (
          <button key={k} className={`btn ${filter === k ? 'on' : ''}`} onClick={() => setFilter(k)}>
            {label}
          </button>
        ))}
      </div>

      {items.length === 0 ? (
        <p className="muted" style={{ textAlign: 'center', padding: '24px 0' }}>
          还没有收进签簿的纸签。撕掉今天这一页，拉出纸缝里露出的小签试试吧！
        </p>
      ) : (
        <div className="slips-grid">
          {items.map((item, idx) => {
            const def = FORTUNE_SLIP_MAP[item.slipId];
            if (!def) return null;
            return (
              <div key={`${item.slipId}-${item.drawnAt}-${idx}`} className={`slip-card tier-${def.tier}`}>
                <div className="slip-card-top">
                  <span className="slip-badge">{def.badge}</span>
                  <span className="slip-seal">{def.seal}</span>
                </div>
                <div className="slip-headline">{def.headline}</div>
                <p className="slip-body">{def.body}</p>
                <div className="slip-date">{item.dateKey}</div>
              </div>
            );
          })}
        </div>
      )}
    </Sheet>
  );
}
