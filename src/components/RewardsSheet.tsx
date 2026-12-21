import { Lock, Scissors } from 'lucide-react';
import { Sheet } from './Sheets';
import { REWARD_STAMPS, SHREDDER_UNLOCK_AT } from '../content/rewards';
import { HandStampGraphic } from './Paper';

interface RewardsSheetProps {
  tornCount: number;
  activeStampId: string | null;
  onSelectStamp: (stampId: string) => void;
  onOpenShredder: () => void;
  onClose: () => void;
}

export default function RewardsSheet(p: RewardsSheetProps) {
  const shredderUnlocked = p.tornCount >= SHREDDER_UNLOCK_AT;

  return (
    <Sheet onClose={p.onClose} title="手工印章盒 & 小彩蛋">
      <p className="muted" style={{ marginTop: 0 }}>
        累计已撕下 <b>{p.tornCount}</b> 张日历。撕满对应张数，自动解锁喜茶风手绘手工印章与隐藏小彩蛋。
      </p>

      {/* Easter egg: Retro Desktop Shredder */}
      <div className={`reward-banner ${shredderUnlocked ? 'is-unlocked' : 'is-locked'}`}>
        <div className="rb-left">
          <Scissors size={18} />
          <div>
            <div className="rb-title">
              复古桌面碎纸机 {shredderUnlocked ? '· 已解锁' : `· 撕满 ${SHREDDER_UNLOCK_AT} 张解锁`}
            </div>
            <div className="rb-sub">
              {shredderUnlocked
                ? '不想留的烦恼页，咔嚓切成 14 条白纸条直接翻篇'
                : `再撕 ${Math.max(0, SHREDDER_UNLOCK_AT - p.tornCount)} 张日历即可解锁`}
            </div>
          </div>
        </div>
        {shredderUnlocked ? (
          <button className="btn" onClick={p.onOpenShredder}>
            打开碎纸机
          </button>
        ) : (
          <span className="rb-lock">
            <Lock size={15} />
          </span>
        )}
      </div>

      {/* 6 HEYTEA Hand-Carved Reward Stamps */}
      <div className="stamps-grid">
        {REWARD_STAMPS.map((s) => {
          const unlocked = p.tornCount >= s.unlockAt;
          const selected = p.activeStampId === s.id;
          return (
            <button
              key={s.id}
              className={`stamp-card ${unlocked ? 'is-unlocked' : 'is-locked'} ${selected ? 'is-sel' : ''}`}
              disabled={!unlocked}
              onClick={() => unlocked && p.onSelectStamp(s.id)}
              title={s.desc}
            >
              <div className="sc-art">
                <HandStampGraphic stampId={s.id} />
                {!unlocked && (
                  <span className="sc-lock-badge">
                    <Lock size={12} /> {s.unlockAt}张
                  </span>
                )}
              </div>
              <div className="sc-name">{s.name}</div>
              <div className="sc-meta">{unlocked ? '点击去盖章' : `还差 ${s.unlockAt - p.tornCount} 张`}</div>
            </button>
          );
        })}
      </div>
    </Sheet>
  );
}
