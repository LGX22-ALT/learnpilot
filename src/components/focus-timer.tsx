"use client";

import { Check, Clock3, LoaderCircle, Pause, Play, Square, TimerReset, X } from "lucide-react";
import { createContext, useContext, useEffect, useMemo, useState } from "react";

export interface FocusTask {
  planId: string;
  taskId: string;
  title: string;
  planTitle: string;
}

interface TimerState {
  task: FocusTask;
  durationSeconds: number;
  remainingSeconds: number;
  startedAt: string;
  endAt: number | null;
}

interface FocusContextValue {
  openFocus: (task: FocusTask) => void;
}

const FocusContext = createContext<FocusContextValue | null>(null);
const storageKey = "learnpilot-focus-timer";

function localDate() {
  const date = new Date();
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;
}

function readStoredTimer(): TimerState | null {
  try {
    const parsed = JSON.parse(localStorage.getItem(storageKey) ?? "null") as TimerState | null;
    return parsed?.task?.taskId && parsed.durationSeconds > 0 ? parsed : null;
  } catch {
    return null;
  }
}

export function FocusTimerProvider({ children }: { children: React.ReactNode }) {
  const [launcher, setLauncher] = useState<FocusTask | null>(null);
  const [timer, setTimer] = useState<TimerState | null>(null);
  const [now, setNow] = useState(0);
  const [customMinutes, setCustomMinutes] = useState(35);
  const [manualMinutes, setManualMinutes] = useState(30);
  const [completeTask, setCompleteTask] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    const id = window.setTimeout(() => {
      setTimer(readStoredTimer());
      setNow(Date.now());
    }, 0);
    return () => window.clearTimeout(id);
  }, []);
  useEffect(() => {
    if (timer) localStorage.setItem(storageKey, JSON.stringify(timer));
    else localStorage.removeItem(storageKey);
  }, [timer]);
  useEffect(() => {
    if (!timer?.endAt) return;
    const id = window.setInterval(() => setNow(Date.now()), 1000);
    return () => window.clearInterval(id);
  }, [timer?.endAt]);

  const remaining = timer?.endAt
    ? Math.max(0, Math.ceil((timer.endAt - now) / 1000))
    : timer?.remainingSeconds ?? 0;

  function begin(task: FocusTask, minutes: number) {
    const seconds = Math.max(60, Math.round(minutes * 60));
    const startedAt = new Date().toISOString();
    setTimer({ task, durationSeconds: seconds, remainingSeconds: seconds, startedAt, endAt: Date.now() + seconds * 1000 });
    setNow(Date.now());
    setLauncher(null);
    setError("");
  }

  function pause() {
    if (!timer) return;
    setTimer({ ...timer, remainingSeconds: remaining, endAt: null });
  }

  function resume() {
    if (!timer) return;
    setTimer({ ...timer, endAt: Date.now() + timer.remainingSeconds * 1000 });
    setNow(Date.now());
  }

  async function saveSession(task: FocusTask, minutes: number, startedAt?: string) {
    setSaving(true);
    setError("");
    const response = await fetch("/api/study-sessions", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ planId: task.planId, taskId: task.taskId, sessionDate: localDate(), durationMinutes: Math.max(1, Math.round(minutes)), startedAt, note: "", completeTask }),
    });
    if (!response.ok) {
      const result = await response.json().catch(() => null) as { error?: string } | null;
      setError(result?.error ?? "专注记录保存失败");
      setSaving(false);
      return false;
    }
    setSaving(false);
    setCompleteTask(false);
    return true;
  }

  async function finishTimer() {
    if (!timer) return;
    const elapsedMinutes = Math.max(1, Math.round((timer.durationSeconds - remaining) / 60));
    if (await saveSession(timer.task, elapsedMinutes, timer.startedAt)) setTimer(null);
  }

  async function saveManual() {
    if (!launcher) return;
    if (await saveSession(launcher, manualMinutes)) setLauncher(null);
  }

  const value = useMemo(() => ({ openFocus: setLauncher }), []);
  const minutesText = String(Math.floor(remaining / 60)).padStart(2, "0");
  const secondsText = String(remaining % 60).padStart(2, "0");

  return (
    <FocusContext.Provider value={value}>
      {children}
      {launcher && (
        <div className="modal-backdrop" role="presentation" onMouseDown={(event) => event.target === event.currentTarget && setLauncher(null)}>
          <section className="modal-panel focus-launcher" role="dialog" aria-modal="true" aria-labelledby="focus-launcher-title">
            <button className="icon-button modal-close" type="button" onClick={() => setLauncher(null)} aria-label="关闭"><X size={18} /></button>
            <span className="modal-icon"><Clock3 size={20} /></span>
            <h2 id="focus-launcher-title">开始专注</h2>
            <p>{launcher.title}</p>
            <div className="preset-grid">
              <button type="button" onClick={() => begin(launcher, 25)}><strong>25</strong><span>分钟</span></button>
              <button type="button" onClick={() => begin(launcher, 50)}><strong>50</strong><span>分钟</span></button>
              <label><span>自定义</span><input type="number" min={5} max={180} value={customMinutes} onChange={(event) => setCustomMinutes(Number(event.target.value))} /></label>
            </div>
            <button className="button button-primary" type="button" onClick={() => begin(launcher, customMinutes)}><Play size={16} />按自定义时长开始</button>
            <div className="manual-log">
              <div><strong>补录学习时间</strong><span>用于已经完成但没有计时的学习</span></div>
              <div><input aria-label="补录分钟" type="number" min={1} max={720} value={manualMinutes} onChange={(event) => setManualMinutes(Number(event.target.value))} /><button className="button button-secondary button-small" type="button" onClick={() => void saveManual()} disabled={saving}>{saving ? <LoaderCircle className="spin" size={15} /> : <Check size={15} />}记录</button></div>
            </div>
            <label className="complete-option"><input type="checkbox" checked={completeTask} onChange={(event) => setCompleteTask(event.target.checked)} />同时标记任务完成</label>
            {error && <p className="form-error" role="alert">{error}</p>}
          </section>
        </div>
      )}
      {timer && (
        <aside className="focus-dock" aria-live="polite">
          <div className="focus-dock-copy"><span>{timer.task.planTitle}</span><strong>{timer.task.title}</strong></div>
          <time>{minutesText}:{secondsText}</time>
          <div className="focus-dock-actions">
            {timer.endAt && remaining > 0
              ? <button className="icon-button" type="button" onClick={pause} aria-label="暂停计时"><Pause size={17} /></button>
              : remaining > 0 && <button className="icon-button" type="button" onClick={resume} aria-label="继续计时"><Play size={17} /></button>}
            <button className="button button-primary button-small" type="button" onClick={() => void finishTimer()} disabled={saving}>{saving ? <LoaderCircle className="spin" size={15} /> : <Square size={14} />}结束并记录</button>
            <button className="icon-button danger" type="button" onClick={() => setTimer(null)} aria-label="取消计时"><X size={17} /></button>
          </div>
          {error && <p className="form-error">{error}</p>}
        </aside>
      )}
    </FocusContext.Provider>
  );
}

export function FocusStartButton({ task, compact = false }: { task: FocusTask; compact?: boolean }) {
  const context = useContext(FocusContext);
  if (!context) throw new Error("FocusStartButton 必须位于 FocusTimerProvider 内");
  return <button className={compact ? "icon-button task-tool" : "button button-secondary button-small"} type="button" onClick={() => context.openFocus(task)} title="开始专注" aria-label={`开始专注：${task.title}`}><TimerReset size={compact ? 16 : 15} />{!compact && "专注"}</button>;
}
