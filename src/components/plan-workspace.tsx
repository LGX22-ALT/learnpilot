"use client";

import {
  AlertTriangle,
  ArrowLeft,
  CalendarDays,
  Check,
  CheckCircle2,
  ChevronDown,
  Clock3,
  Download,
  FileJson,
  History,
  Layers3,
  Lightbulb,
  LoaderCircle,
  RefreshCcw,
  RotateCcw,
  Sparkles,
  Target,
  Trash2,
} from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCallback, useMemo, useState } from "react";
import { AccessUnlock } from "@/components/access-unlock";
import { ProgressRing } from "@/components/progress-ring";
import { downloadText, planToMarkdown } from "@/lib/export";
import type { PlanBundle } from "@/lib/data";
import type { StudyPlan, TaskProgress } from "@/lib/schemas";
import { readPlanStream } from "@/lib/stream-client";

type Tab = "overview" | "roadmap" | "progress" | "history";

const tabs: Array<{ id: Tab; label: string; icon: typeof Layers3 }> = [
  { id: "overview", label: "总览", icon: Layers3 },
  { id: "roadmap", label: "周计划", icon: CalendarDays },
  { id: "progress", label: "进度", icon: CheckCircle2 },
  { id: "history", label: "版本", icon: History },
];

export function PlanWorkspace({ bundle }: { bundle: PlanBundle }) {
  const router = useRouter();
  const [plan, setPlan] = useState(bundle.plan.content);
  const [progress, setProgress] = useState<TaskProgress[]>(bundle.progress);
  const [activeTab, setActiveTab] = useState<Tab>("overview");
  const [openWeeks, setOpenWeeks] = useState<number[]>([1]);
  const [instruction, setInstruction] = useState("");
  const [refining, setRefining] = useState(false);
  const [refineStatus, setRefineStatus] = useState("等待调整");
  const [refineError, setRefineError] = useState("");
  const [unlocked, setUnlocked] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const onAccessChange = useCallback((value: boolean) => setUnlocked(value), []);

  const completeIds = useMemo(() => new Set(progress.filter((item) => item.completed).map((item) => item.task_id)), [progress]);
  const allTasks = plan.weeks.flatMap((week) => week.tasks);
  const progressValue = allTasks.length ? (completeIds.size / allTasks.length) * 100 : 0;
  const completedHours = allTasks.filter((task) => completeIds.has(task.id)).reduce((sum, task) => sum + task.hours, 0);
  const totalHours = allTasks.reduce((sum, task) => sum + task.hours, 0);

  async function toggleTask(taskId: string) {
    const completed = !completeIds.has(taskId);
    const previous = progress;
    setProgress((items) => {
      const rest = items.filter((item) => item.task_id !== taskId);
      return [...rest, { plan_id: bundle.plan.id, task_id: taskId, completed, completed_at: completed ? new Date().toISOString() : null }];
    });
    const response = await fetch(`/api/plans/${bundle.plan.id}/tasks/${encodeURIComponent(taskId)}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ completed }),
    });
    if (!response.ok) setProgress(previous);
  }

  async function refine(event: React.FormEvent) {
    event.preventDefault();
    if (!unlocked) {
      setRefineError("请先输入演示访问码");
      return;
    }
    if (instruction.trim().length < 4) {
      setRefineError("请更具体地描述调整要求");
      return;
    }
    setRefining(true);
    setRefineError("");
    setRefineStatus("正在连接模型…");
    try {
      const response = await fetch(`/api/plans/${bundle.plan.id}/refine`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ instruction }),
      });
      await readPlanStream(response, (event) => {
        if (event.type === "status") setRefineStatus(event.message);
        if (event.type === "partial") setRefineStatus("正在重新编排路线…");
        if (event.type === "error") throw new Error(event.message);
        if (event.type === "complete") {
          setPlan(event.plan);
          setInstruction("");
          setRefineStatus("新版本已保存");
          setRefining(false);
          router.refresh();
        }
      });
    } catch (caught) {
      setRefineError(caught instanceof Error ? caught.message : "调整失败");
      setRefining(false);
      setRefineStatus("调整中断");
    }
  }

  async function restore(revision: number) {
    const response = await fetch(`/api/plans/${bundle.plan.id}/restore`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ revision }),
    });
    if (response.ok) router.refresh();
  }

  async function removePlan() {
    if (!window.confirm("确定删除这份学习计划及全部历史版本吗？")) return;
    setDeleting(true);
    const response = await fetch(`/api/plans/${bundle.plan.id}`, { method: "DELETE" });
    if (response.ok) router.push("/dashboard");
    else setDeleting(false);
  }

  function exportMarkdown() {
    downloadText(`${plan.title}.md`, planToMarkdown(plan, bundle.plan.input, progress), "text/markdown;charset=utf-8");
  }

  function exportJson() {
    downloadText(`${plan.title}.json`, JSON.stringify({ input: bundle.plan.input, plan, progress }, null, 2), "application/json;charset=utf-8");
  }

  return (
    <div className="plan-page">
      <div className="plan-titlebar">
        <div><Link href="/dashboard" className="back-link"><ArrowLeft size={16} />返回概览</Link><span className="plan-version">版本 {bundle.plan.current_revision}</span><h1>{plan.title}</h1><p>{plan.outcome}</p></div>
        <div className="title-actions">
          <button className="button button-secondary" type="button" onClick={exportMarkdown}><Download size={16} />Markdown</button>
          <button className="icon-button" type="button" title="导出 JSON" aria-label="导出 JSON" onClick={exportJson}><FileJson size={18} /></button>
          <button className="icon-button danger" type="button" title="删除计划" aria-label="删除计划" onClick={removePlan} disabled={deleting}>{deleting ? <LoaderCircle className="spin" size={18} /> : <Trash2 size={18} />}</button>
        </div>
      </div>

      <div className="plan-toolbar">
        <div className="tabs" role="tablist" aria-label="计划视图">
          {tabs.map((tab) => <button type="button" role="tab" aria-selected={activeTab === tab.id} className={activeTab === tab.id ? "tab active" : "tab"} onClick={() => setActiveTab(tab.id)} key={tab.id}><tab.icon size={16} />{tab.label}</button>)}
        </div>
        <div className="compact-progress"><span>{completeIds.size}/{allTasks.length} 项完成</span><i><b style={{ width: `${progressValue}%` }} /></i></div>
      </div>

      <div className="plan-layout">
        <div className="plan-view">
          {activeTab === "overview" && <Overview plan={plan} input={bundle.plan.input} progressValue={progressValue} />}
          {activeTab === "roadmap" && (
            <section className="roadmap-view">
              <div className="view-heading"><div><h2>逐周路线</h2><p>{plan.weeks.length} 周 · {totalHours} 小时</p></div><button className="text-link" type="button" onClick={() => setOpenWeeks(openWeeks.length === plan.weeks.length ? [] : plan.weeks.map((week) => week.week))}>{openWeeks.length === plan.weeks.length ? "全部收起" : "全部展开"}</button></div>
              <div className="week-list">{plan.weeks.map((week) => {
                const open = openWeeks.includes(week.week);
                const done = week.tasks.filter((task) => completeIds.has(task.id)).length;
                return <article className={open ? "week-row open" : "week-row"} key={week.week}>
                  <button className="week-summary" type="button" onClick={() => setOpenWeeks((items) => items.includes(week.week) ? items.filter((item) => item !== week.week) : [...items, week.week])} aria-expanded={open}>
                    <span className="week-number">{String(week.week).padStart(2, "0")}</span><div><small>{week.dateRange}</small><strong>{week.theme}</strong></div><span className="week-hours">{done}/{week.tasks.length} · {week.hours}h</span><ChevronDown size={18} />
                  </button>
                  {open && <div className="week-detail"><p className="week-objective"><Target size={16} />{week.objective}</p><div className="task-list">{week.tasks.map((task) => <label className={completeIds.has(task.id) ? "task-row complete" : "task-row"} key={task.id}><input type="checkbox" checked={completeIds.has(task.id)} onChange={() => void toggleTask(task.id)} /><span className="custom-check">{completeIds.has(task.id) && <Check size={14} />}</span><div><strong>{task.title}</strong><p>{task.description}</p><small>交付物：{task.deliverable}</small></div><em>{task.hours}h</em></label>)}</div><div className="checkpoint"><CheckCircle2 size={17} /><div><strong>本周检查点</strong><p>{week.checkpoint}</p></div></div></div>}
                </article>;
              })}</div>
            </section>
          )}
          {activeTab === "progress" && <ProgressView plan={plan} completeIds={completeIds} progressValue={progressValue} completedHours={completedHours} totalHours={totalHours} />}
          {activeTab === "history" && <HistoryView revisions={bundle.revisions} current={bundle.plan.current_revision} onRestore={restore} />}
        </div>

        <aside className="refine-panel">
          <div className="refine-head"><span className="refine-icon"><Sparkles size={18} /></span><div><h2>调整计划</h2><p>生成一个新的历史版本</p></div></div>
          <form onSubmit={refine}>
            <textarea value={instruction} onChange={(event) => setInstruction(event.target.value)} rows={4} maxLength={500} placeholder="例如：把第 3 周改为更多实践，并降低工作日任务量" />
            <div className="quick-prompts">{["增加实践任务", "降低每周强度", "提前安排复习"].map((text) => <button type="button" key={text} onClick={() => setInstruction(text)}>{text}</button>)}</div>
            <AccessUnlock onChange={onAccessChange} />
            {refineError && <p className="form-error" role="alert">{refineError}</p>}
            {!refining && refineStatus === "新版本已保存" && <p className="success-message" role="status"><Check size={15} />新版本已保存</p>}
            <button className="button button-primary refine-button" type="submit" disabled={refining || !unlocked}>{refining ? <><LoaderCircle className="spin" size={17} />{refineStatus}</> : <><RefreshCcw size={17} />生成新版本</>}</button>
          </form>
          <div className="refine-note"><Lightbulb size={16} /><p>新版本不会覆盖历史记录，已完成且未变化的任务会保留进度。</p></div>
        </aside>
      </div>
    </div>
  );
}

function Overview({ plan, input, progressValue }: { plan: StudyPlan; input: PlanBundle["plan"]["input"]; progressValue: number }) {
  return <div className="overview-view">
    <section className="overview-lead"><div><span className="eyebrow">PLAN BRIEF</span><h2>{plan.summary}</h2><div className="overview-meta"><span><CalendarDays size={16} />{input.durationWeeks} 周</span><span><Clock3 size={16} />每周 {input.weeklyHours} 小时</span><span><Target size={16} />{input.targetOutcome}</span></div></div><ProgressRing value={progressValue} size={112} /></section>
    <section className="milestone-section"><div className="view-heading"><div><h2>关键里程碑</h2><p>用交付物验证进展</p></div></div><div className="milestone-track">{plan.milestones.map((item, index) => <div className="milestone" key={`${item.week}-${item.title}`}><span>{index + 1}</span><div><small>第 {item.week} 周</small><strong>{item.title}</strong><p>{item.evidence}</p></div></div>)}</div></section>
    <section className="risk-section"><div className="view-heading"><div><h2>风险与调整</h2><p>预先处理容易中断的节点</p></div></div><div className="risk-grid">{plan.risks.map((item) => <div className="risk-item" key={item.risk}><AlertTriangle size={17} /><div><strong>{item.risk}</strong><p>{item.response}</p></div></div>)}</div></section>
    <section className="keyword-section"><div><h2>资源搜索关键词</h2><p>{plan.resourceKeywords.join(" · ")}</p></div></section>
  </div>;
}

function ProgressView({ plan, completeIds, progressValue, completedHours, totalHours }: { plan: StudyPlan; completeIds: Set<string>; progressValue: number; completedHours: number; totalHours: number }) {
  return <section className="progress-view"><div className="view-heading"><div><h2>执行进度</h2><p>按任务与投入时间汇总</p></div></div><div className="progress-hero"><ProgressRing value={progressValue} size={132} /><div className="progress-numbers"><div><strong>{completeIds.size}</strong><small>已完成任务</small></div><div><strong>{completedHours}</strong><small>已完成小时</small></div><div><strong>{Math.max(0, totalHours - completedHours)}</strong><small>剩余小时</small></div></div></div><div className="weekly-chart" aria-label="每周任务完成度">{plan.weeks.map((week) => { const value = week.tasks.length ? week.tasks.filter((task) => completeIds.has(task.id)).length / week.tasks.length * 100 : 0; return <div className="chart-row" key={week.week}><span>W{week.week}</span><i><b style={{ width: `${value}%` }} /></i><strong>{Math.round(value)}%</strong></div>; })}</div></section>;
}

function HistoryView({ revisions, current, onRestore }: { revisions: PlanBundle["revisions"]; current: number; onRestore: (revision: number) => Promise<void> }) {
  return <section className="history-view"><div className="view-heading"><div><h2>版本历史</h2><p>每次 AI 调整都会保留完整快照</p></div></div><div className="history-list">{revisions.map((revision) => <article className="history-row" key={revision.id}><span className="history-marker">v{revision.revision}</span><div><strong>{revision.instruction ?? "初始计划"}</strong><p>{new Intl.DateTimeFormat("zh-CN", { dateStyle: "medium", timeStyle: "short" }).format(new Date(revision.created_at))}</p></div>{revision.revision === current ? <span className="current-badge">当前版本</span> : <button className="button button-secondary button-small" type="button" onClick={() => void onRestore(revision.revision)}><RotateCcw size={14} />恢复</button>}</article>)}</div></section>;
}
