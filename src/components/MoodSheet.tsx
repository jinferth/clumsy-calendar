import { useState } from 'react';
import { RefreshCw, Send, Sparkles, Wand2 } from 'lucide-react';
import { Sheet } from './Sheets';
import { HEYTEA_ART_MAP } from '../content/heyteaArt';
import { generateMoodPage, type MoodAiRequest, type MoodAiResult } from '../utils/moodAi';

const QUICK_MOODS = [
  '今天加班好累，只想躺平喝杯热茶',
  '在工位偷偷摸鱼看窗外云飘',
  '下班吹了晚风，突然觉得很治愈',
  '外面下小雨了，想吃一碗热汤面',
  '有点小焦虑，需要慢下来喘口气',
  '今天顺顺利利，心情像冰西瓜一样甜',
];

export function MoodSheet(p: {
  dateKey: string;
  onApply: (targetDateKey: string, res: MoodAiResult, openExport?: boolean) => void;
  onClose: () => void;
  toast: (s: string) => void;
}) {
  const [tab, setTab] = useState<'today' | 'gift'>('today');
  const [mood, setMood] = useState('');
  const [recipient, setRecipient] = useState('');
  const [occasion, setOccasion] = useState<MoodAiRequest['occasion']>('birthday');
  const [targetDate, setTargetDate] = useState(p.dateKey);
  const [loading, setLoading] = useState(false);
  const [reroll, setReroll] = useState(0);
  const [preview, setPreview] = useState<MoodAiResult | null>(null);

  const runGenerate = async (nextReroll: number, overrideMood?: string) => {
    const text = (overrideMood ?? mood).trim();
    if (!text && tab === 'today') {
      p.toast('先写一句今天的心情吧');
      return;
    }
    if (tab === 'gift' && !recipient.trim()) {
      p.toast('填一下收信人的昵称吧');
      return;
    }
    setLoading(true);
    try {
      const res = await generateMoodPage({
        mood: text || (occasion === 'birthday' ? '生日快乐，万事胜意' : '纪念这一天'),
        dateKey: tab === 'gift' ? targetDate : p.dateKey,
        recipient: tab === 'gift' ? recipient.trim() : undefined,
        occasion: tab === 'gift' ? occasion : 'today',
        reroll: nextReroll,
      });
      setPreview(res);
      setReroll(nextReroll);
    } finally {
      setLoading(false);
    }
  };

  const previewArt = preview ? HEYTEA_ART_MAP[preview.artId] : null;

  return (
    <Sheet onClose={p.onClose} title="今日情绪签 · AI 写一页">
      <div className="row tabs" style={{ marginBottom: 12 }}>
        <button
          className={`btn ${tab === 'today' ? 'on' : ''}`}
          onClick={() => {
            setTab('today');
            setPreview(null);
          }}
        >
          <Sparkles size={14} style={{ marginRight: 4, verticalAlign: -2 }} />
          写给今天的自己
        </button>
        <button
          className={`btn ${tab === 'gift' ? 'on' : ''}`}
          onClick={() => {
            setTab('gift');
            setPreview(null);
          }}
        >
          <Send size={14} style={{ marginRight: 4, verticalAlign: -2 }} />
          换个日期写给 TA
        </button>
      </div>

      {tab === 'gift' && (
        <div className="mood-gift-row">
          <input
            type="text"
            className="mood-input-sm"
            placeholder="写给谁（如：小圆）"
            maxLength={10}
            value={recipient}
            onChange={(e) => setRecipient(e.target.value)}
          />
          <input
            type="date"
            className="mood-input-sm"
            value={targetDate}
            onChange={(e) => setTargetDate(e.target.value || p.dateKey)}
          />
          <select
            className="mood-input-sm"
            value={occasion}
            onChange={(e) => setOccasion(e.target.value as MoodAiRequest['occasion'])}
          >
            <option value="birthday">生日祝福</option>
            <option value="anniversary">纪念日</option>
            <option value="cheer">日常打气</option>
          </select>
        </div>
      )}

      <textarea
        className="mood-textarea"
        rows={2}
        maxLength={60}
        placeholder={
          tab === 'today'
            ? '说一句今天的碎碎念（如：下班吹了晚风，想喝杯冰美式…）'
            : '写一句想对 TA 说的话（可留空，AI 会帮你写）'
        }
        value={mood}
        onChange={(e) => setMood(e.target.value)}
      />

      {tab === 'today' && (
        <div className="mood-chips">
          {QUICK_MOODS.map((q) => (
            <button
              key={q}
              className="mood-chip"
              onClick={() => {
                setMood(q);
                runGenerate(0, q);
              }}
            >
              {q.slice(0, 10)}…
            </button>
          ))}
        </div>
      )}

      <div className="row" style={{ marginTop: 10 }}>
        <button className="btn big" disabled={loading} onClick={() => runGenerate(0)}>
          <Wand2 size={15} style={{ marginRight: 5, verticalAlign: -2 }} />
          {loading ? '正在从 400 幅画里挑一页…' : '1 秒生成专属日历页'}
        </button>
      </div>

      {preview && previewArt && (
        <div className="mood-preview-card">
          <div className="mood-preview-art">
            <img src={previewArt.src} alt={previewArt.label} />
            <span className="mood-preview-tag">{previewArt.label}</span>
          </div>
          <div className="mood-preview-copy">
            <div className="mood-preview-title" style={{ borderBottomColor: preview.accentHex }}>
              {preview.title}
            </div>
            <p>{preview.sub1}</p>
            <p>{preview.sub2}</p>
            <span className="mood-preview-note">
              ✎ {preview.note} · {preview.source === 'ai' ? 'AI 定制' : '400 图语义精配'}
            </span>
          </div>
          <div className="mood-preview-actions">
            <button className="btn" disabled={loading} onClick={() => runGenerate(reroll + 1)}>
              <RefreshCw size={14} style={{ marginRight: 4, verticalAlign: -2 }} />
              换一版
            </button>
            <button
              className="btn"
              onClick={() => p.onApply(tab === 'gift' ? targetDate : p.dateKey, preview, false)}
            >
              贴到这一天
            </button>
            <button
              className="btn on"
              onClick={() => p.onApply(tab === 'gift' ? targetDate : p.dateKey, preview, true)}
            >
              贴上并导出分享图
            </button>
          </div>
        </div>
      )}
    </Sheet>
  );
}
