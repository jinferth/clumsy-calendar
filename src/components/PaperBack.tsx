import { useRef, useState } from 'react';
import { RotateCw, Plus, X } from 'lucide-react';
import type { DayEntry, LunarDayInfo, TodoItem } from '../types';
import { infoLine } from '../utils/poster';
import { playPencilSound } from '../utils/sound';

interface PaperBackProps {
  info: LunarDayInfo;
  entry?: DayEntry;
  onDiaryChange: (text: string) => void;
  onTodosChange: (todos: TodoItem[]) => void;
  onFlipBack: () => void;
}

export default function PaperBack(p: PaperBackProps) {
  const { info, entry } = p;
  const todos = entry?.todos ?? [];
  const [draftTodo, setDraftTodo] = useState('');
  const lastTap = useRef<{ t: number; x: number; y: number } | null>(null);

  const onBackUp = (e: React.PointerEvent) => {
    if ((e.target as HTMLElement).closest('textarea, input, button, .todo-text')) {
      lastTap.current = null;
      return;
    }
    const now = performance.now();
    const prev = lastTap.current;
    if (prev && now - prev.t < 360 && Math.hypot(e.clientX - prev.x, e.clientY - prev.y) < 32) {
      lastTap.current = null;
      p.onFlipBack();
    } else {
      lastTap.current = { t: now, x: e.clientX, y: e.clientY };
    }
  };

  const addTodo = () => {
    const text = draftTodo.trim();
    if (!text || todos.length >= 3) return;
    playPencilSound();
    p.onTodosChange([...todos, { id: String(Date.now()), text, done: false }]);
    setDraftTodo('');
  };

  const toggleTodo = (id: string) => {
    playPencilSound();
    p.onTodosChange(todos.map((t) => (t.id === id ? { ...t, done: !t.done } : t)));
  };

  const removeTodo = (id: string) => {
    p.onTodosChange(todos.filter((t) => t.id !== id));
  };

  return (
    <div
      className="paper-face paper-back"
      onPointerDown={(e) => e.stopPropagation()}
      onPointerUp={onBackUp}
    >
      <div className="paper-noise" />
      <div className="tear-perf" aria-hidden />

      <div className="back-inner">
        <div className="back-head">
          <div>
            <div className="back-date">
              {info.year}.{info.month}.{info.day} · {info.weekdayShort}
            </div>
            <div className="back-lunar">{infoLine(info)} · 纸背面</div>
          </div>
          <button className="back-flip-btn" onClick={p.onFlipBack} title="翻回正面">
            <RotateCw size={14} />
            <span>翻回正面</span>
          </button>
        </div>

        <div className="back-section">
          <div className="back-label">今日小记</div>
          <textarea
            className="back-diary"
            value={entry?.diary ?? ''}
            placeholder="翻到纸背面，随手记几句今天的碎碎念…"
            onChange={(e) => p.onDiaryChange(e.target.value)}
          />
        </div>

        <div className="back-section back-todos">
          <div className="back-label">今天的小事（{todos.length}/3）</div>
          <div className="todo-list">
            {todos.map((item) => (
              <div key={item.id} className={`todo-row ${item.done ? 'is-done' : ''}`}>
                <button
                  className="todo-check"
                  onClick={() => toggleTodo(item.id)}
                  aria-label={item.done ? '取消完成' : '标记完成'}
                >
                  <svg viewBox="0 0 20 20">
                    <circle cx="10" cy="10" r="7.5" fill="none" stroke="currentColor" strokeWidth="1.3" />
                    {item.done && (
                      <path
                        d="M6.2 10.4 L9 13.2 L14.4 6.8"
                        fill="none"
                        stroke="#a95a4d"
                        strokeWidth="1.7"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                      />
                    )}
                  </svg>
                </button>
                <span className="todo-text" onClick={() => toggleTodo(item.id)}>
                  {item.text}
                  {item.done && (
                    <svg className="todo-strike" viewBox="0 0 200 16" preserveAspectRatio="none" aria-hidden>
                      <path
                        d="M2 9 Q 55 5, 108 10 T 198 7"
                        fill="none"
                        stroke="#a95a4d"
                        strokeWidth="2.1"
                        strokeLinecap="round"
                        opacity="0.72"
                      />
                    </svg>
                  )}
                </span>
                <button className="todo-del" onClick={() => removeTodo(item.id)} aria-label="删除">
                  <X size={13} />
                </button>
              </div>
            ))}
          </div>

          {todos.length < 3 && (
            <div className="todo-add">
              <input
                type="text"
                maxLength={22}
                value={draftTodo}
                placeholder="写一件今天想做的小事…"
                onChange={(e) => setDraftTodo(e.target.value)}
                onKeyDown={(e) => e.key === 'Enter' && addTodo()}
              />
              <button onClick={addTodo} disabled={!draftTodo.trim()} title="添加">
                <Plus size={15} />
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
