"use client";

import { CalendarClock, Check, Clock3 } from "lucide-react";
import { useMemo, useState } from "react";
import { FocusStartButton } from "@/components/focus-timer";
import { TaskNoteButton } from "@/components/task-note-button";

export interface TodayTaskItem {
  blockId: string;
  planId: string;
  taskId: string;
  planTitle: string;
  taskTitle: string;
  deliverable: string;
  scheduledDate: string;
  plannedMinutes: number;
  completed: boolean;
  note: string;
}

export function TodayWorkspace({ initialItems, today }: { initialItems: TodayTaskItem[]; today: string }) {
  const [items, setItems] = useState(initialItems);
  const [error, setError] = useState("");
  const sections = useMemo(() => [
    { id: "overdue", title: "需要重新安排", description: "已过期且尚未完成", items: items.filter((item) => item.scheduledDate < today && !item.completed) },
    { id: "today", title: "今天", description: "按计划推进当前任务", items: items.filter((item) => item.scheduledDate === today) },
    { id: "upcoming", title: "接下来 7 天", description: "提前看清后续负载", items: items.filter((item) => item.scheduledDate > today) },
  ], [items, today]);

  async function toggleTask(item: TodayTaskItem) {
    const completed = !item.completed;
    const previous = items;
    setItems((current) => current.map((row) => row.taskId === item.taskId ? { ...row, completed } : row));
    const response = await fetch(`/api/plans/${item.planId}/tasks/${encodeURIComponent(item.taskId)}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ completed }),
    });
    if (!response.ok) {
      setItems(previous);
      setError("任务状态未能保存，请重试");
    }
  }

  async function reschedule(blockId: string, scheduledDate: string) {
    const previous = items;
    setItems((current) => current.map((row) => row.blockId === blockId ? { ...row, scheduledDate } : row));
    const response = await fetch(`/api/schedule-blocks/${blockId}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ scheduledDate }),
    });
    if (!response.ok) {
      setItems(previous);
      setError("改期未能保存，请重试");
    }
  }

  return (
    <div className="today-workspace">
      {error && <div className="error-banner" role="alert">{error}</div>}
      {sections.map((section) => section.items.length > 0 && (
        <section className={`today-section ${section.id}`} key={section.id}>
          <div className="section-heading"><div><h2>{section.title}</h2><p>{section.description}</p></div><strong>{section.items.length}</strong></div>
          <div className="today-task-list">
            {section.items.map((item) => (
              <article className={item.completed ? "today-task completed" : "today-task"} key={item.blockId}>
                <button className="task-check-button" type="button" onClick={() => void toggleTask(item)} aria-label={`${item.completed ? "取消完成" : "完成"}：${item.taskTitle}`} aria-pressed={item.completed}>{item.completed && <Check size={15} />}</button>
                <div className="today-task-copy"><span>{item.planTitle}</span><strong>{item.taskTitle}</strong><p>{item.deliverable}</p></div>
                <div className="today-task-meta"><span><Clock3 size={14} />{item.plannedMinutes} 分钟</span><label><CalendarClock size={14} /><span className="sr-only">调整日期</span><input type="date" value={item.scheduledDate} onChange={(event) => void reschedule(item.blockId, event.target.value)} /></label></div>
                <div className="today-task-actions">
                  <FocusStartButton compact task={{ planId: item.planId, taskId: item.taskId, title: item.taskTitle, planTitle: item.planTitle }} />
                  <TaskNoteButton compact planId={item.planId} taskId={item.taskId} taskTitle={item.taskTitle} initialNote={item.note} />
                </div>
              </article>
            ))}
          </div>
        </section>
      ))}
      {items.length === 0 && <div className="empty-state compact-empty"><span className="empty-icon"><Check size={24} /></span><h3>今天没有排期</h3><p>可以在学习日历中安排一个任务。</p></div>}
    </div>
  );
}
