"use client";

import { CalendarPlus, ChevronLeft, ChevronRight, Download, LoaderCircle, Trash2 } from "lucide-react";
import { useMemo, useState } from "react";
import type { ScheduleBlock } from "@/lib/schemas";

interface CalendarTask { id: string; title: string; hours: number }
interface CalendarPlan { id: string; title: string; tasks: CalendarTask[] }

function monthKey(date: Date) {
  return `${date.getUTCFullYear()}-${String(date.getUTCMonth() + 1).padStart(2, "0")}`;
}

function shiftMonth(value: string, amount: number) {
  const date = new Date(`${value}-01T00:00:00.000Z`);
  date.setUTCMonth(date.getUTCMonth() + amount);
  return monthKey(date);
}

function monthDays(value: string) {
  const first = new Date(`${value}-01T00:00:00.000Z`);
  const offset = (first.getUTCDay() + 6) % 7;
  const start = new Date(first);
  start.setUTCDate(first.getUTCDate() - offset);
  return Array.from({ length: 42 }, (_, index) => {
    const date = new Date(start);
    date.setUTCDate(start.getUTCDate() + index);
    return date.toISOString().slice(0, 10);
  });
}

export function CalendarWorkspace({ plans, initialBlocks, initialMonth, today }: { plans: CalendarPlan[]; initialBlocks: ScheduleBlock[]; initialMonth: string; today: string }) {
  const [blocks, setBlocks] = useState(initialBlocks);
  const [month, setMonth] = useState(initialMonth);
  const [selectedDate, setSelectedDate] = useState(today.startsWith(initialMonth) ? today : `${initialMonth}-01`);
  const [planId, setPlanId] = useState(plans[0]?.id ?? "");
  const [taskId, setTaskId] = useState(plans[0]?.tasks[0]?.id ?? "");
  const [minutes, setMinutes] = useState(50);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const days = useMemo(() => monthDays(month), [month]);
  const planMap = useMemo(() => new Map(plans.map((plan) => [plan.id, plan])), [plans]);
  const blockCount = useMemo(() => new Map(blocks.map((block) => [block.task_id, (blocks.filter((item) => item.task_id === block.task_id).length)])), [blocks]);
  const selectedPlan = planMap.get(planId);
  const selectedBlocks = blocks.filter((block) => block.scheduled_date === selectedDate);
  const monthBlocks = blocks.filter((block) => block.scheduled_date.startsWith(month)).sort((a, b) => a.scheduled_date.localeCompare(b.scheduled_date));

  function taskTitle(block: ScheduleBlock) {
    return planMap.get(block.plan_id)?.tasks.find((task) => task.id === block.task_id)?.title ?? "历史任务";
  }

  function planTitle(block: ScheduleBlock) {
    return planMap.get(block.plan_id)?.title ?? "学习计划";
  }

  function changeMonth(amount: number) {
    const next = shiftMonth(month, amount);
    setMonth(next);
    setSelectedDate(`${next}-01`);
  }

  async function createBlock(event: React.FormEvent) {
    event.preventDefault();
    setSaving(true);
    setError("");
    const response = await fetch("/api/schedule-blocks", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ planId, taskId, scheduledDate: selectedDate, plannedMinutes: minutes }) });
    if (response.ok) {
      const created = await response.json() as ScheduleBlock;
      setBlocks((current) => [...current, created]);
    } else setError(((await response.json().catch(() => null)) as { error?: string } | null)?.error ?? "学习时段添加失败");
    setSaving(false);
  }

  async function updateBlock(id: string, update: { scheduledDate?: string; plannedMinutes?: number }) {
    const previous = blocks;
    setBlocks((current) => current.map((block) => block.id === id ? { ...block, ...(update.scheduledDate ? { scheduled_date: update.scheduledDate } : {}), ...(update.plannedMinutes ? { planned_minutes: update.plannedMinutes } : {}) } : block));
    const response = await fetch(`/api/schedule-blocks/${id}`, { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify(update) });
    if (!response.ok) { setBlocks(previous); setError("学习时段调整失败"); }
  }

  async function removeBlock(id: string) {
    const previous = blocks;
    setBlocks((current) => current.filter((block) => block.id !== id));
    const response = await fetch(`/api/schedule-blocks/${id}`, { method: "DELETE" });
    if (!response.ok) { setBlocks(previous); setError("学习时段删除失败"); }
  }

  const monthLabel = new Intl.DateTimeFormat("zh-CN", { year: "numeric", month: "long", timeZone: "UTC" }).format(new Date(`${month}-01T00:00:00.000Z`));

  return (
    <div className="calendar-layout">
      <section className="calendar-main">
        <div className="calendar-toolbar"><div><button className="icon-button" type="button" onClick={() => changeMonth(-1)} aria-label="上个月"><ChevronLeft size={18} /></button><h2>{monthLabel}</h2><button className="icon-button" type="button" onClick={() => changeMonth(1)} aria-label="下个月"><ChevronRight size={18} /></button></div><a className="button button-secondary button-small" href="/api/calendar/export"><Download size={15} />导出 ICS</a></div>
        <div className="calendar-weekdays" aria-hidden="true">{["一", "二", "三", "四", "五", "六", "日"].map((day) => <span key={day}>周{day}</span>)}</div>
        <div className="calendar-grid" aria-label={`${monthLabel}学习日历`}>
          {days.map((date) => {
            const dateBlocks = blocks.filter((block) => block.scheduled_date === date);
            return <button className={`${date.startsWith(month) ? "calendar-day" : "calendar-day outside"}${date === selectedDate ? " selected" : ""}${date === today ? " today" : ""}`} type="button" key={date} onClick={() => setSelectedDate(date)} aria-label={`${date}，${dateBlocks.length} 个学习时段`}><span>{Number(date.slice(-2))}</span><div>{dateBlocks.slice(0, 2).map((block) => <i key={block.id}>{taskTitle(block)}</i>)}{dateBlocks.length > 2 && <em>+{dateBlocks.length - 2}</em>}</div></button>;
          })}
        </div>
        <div className="calendar-agenda">
          {monthBlocks.length ? monthBlocks.map((block) => <button type="button" key={block.id} onClick={() => setSelectedDate(block.scheduled_date)}><time>{new Intl.DateTimeFormat("zh-CN", { month: "numeric", day: "numeric", weekday: "short", timeZone: "UTC" }).format(new Date(`${block.scheduled_date}T00:00:00.000Z`))}</time><div><strong>{taskTitle(block)}</strong><span>{planTitle(block)} · {block.planned_minutes} 分钟</span></div></button>) : <p>这个月还没有学习时段。</p>}
        </div>
      </section>

      <aside className="day-panel">
        <div className="day-panel-head"><span className="eyebrow">DAY PLAN</span><h2>{new Intl.DateTimeFormat("zh-CN", { month: "long", day: "numeric", weekday: "long", timeZone: "UTC" }).format(new Date(`${selectedDate}T00:00:00.000Z`))}</h2><p>{selectedBlocks.reduce((sum, block) => sum + block.planned_minutes, 0)} 分钟已安排</p></div>
        <div className="day-block-list">{selectedBlocks.map((block) => <article key={block.id}><div><span>{planTitle(block)}</span><strong>{taskTitle(block)}</strong></div><label><span>日期</span><input type="date" value={block.scheduled_date} onChange={(event) => void updateBlock(block.id, { scheduledDate: event.target.value })} /></label><label><span>分钟</span><input type="number" min={5} max={480} value={block.planned_minutes} onChange={(event) => void updateBlock(block.id, { plannedMinutes: Number(event.target.value) })} /></label><button className="icon-button danger" type="button" onClick={() => void removeBlock(block.id)} aria-label={`删除：${taskTitle(block)}`}><Trash2 size={16} /></button></article>)}</div>
        <form className="add-block-form" onSubmit={createBlock}>
          <div className="form-section-title"><span><CalendarPlus size={16} /></span><div><h3>添加学习时段</h3><p>一个任务可以拆成多个时段</p></div></div>
          <label className="field"><span>学习计划</span><select value={planId} onChange={(event) => { const next = event.target.value; setPlanId(next); setTaskId(planMap.get(next)?.tasks[0]?.id ?? ""); }}>{plans.map((plan) => <option value={plan.id} key={plan.id}>{plan.title}</option>)}</select></label>
          <label className="field"><span>任务</span><select value={taskId} onChange={(event) => setTaskId(event.target.value)}>{selectedPlan?.tasks.map((task) => <option value={task.id} key={task.id}>{task.title}{blockCount.has(task.id) ? "" : "（未排期）"}</option>)}</select></label>
          <div className="field-grid"><label className="field"><span>日期</span><input type="date" value={selectedDate} onChange={(event) => setSelectedDate(event.target.value)} /></label><label className="field"><span>预计分钟</span><input type="number" min={5} max={480} value={minutes} onChange={(event) => setMinutes(Number(event.target.value))} /></label></div>
          {error && <p className="form-error" role="alert">{error}</p>}
          <button className="button button-primary" type="submit" disabled={!planId || !taskId || saving}>{saving ? <LoaderCircle className="spin" size={16} /> : <CalendarPlus size={16} />}添加到日历</button>
        </form>
      </aside>
    </div>
  );
}
