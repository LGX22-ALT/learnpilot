import Link from "next/link";
import { AlertCircle, ArrowRight, CheckCircle2, Clock3, Flame, Plus } from "lucide-react";
import { PlanCard } from "@/components/plan-card";
import { TodayWorkspace, type TodayTaskItem } from "@/components/today-workspace";
import { requireUser } from "@/lib/auth";
import { getPlanBundle, listPlans } from "@/lib/data";
import { buildExecutionOverview } from "@/lib/execution";

export const metadata = { title: "今日学习" };

function dateKey(date = new Date()) {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;
}

function addDays(value: string, days: number) {
  const date = new Date(`${value}T00:00:00.000Z`);
  date.setUTCDate(date.getUTCDate() + days);
  return date.toISOString().slice(0, 10);
}

export default async function DashboardPage() {
  const user = await requireUser();
  const plans = await listPlans(user.id);
  const bundles = (await Promise.all(plans.map((plan) => getPlanBundle(plan.id, user.id)))).filter((item) => item !== null);
  const today = dateKey();
  const through = addDays(today, 7);
  const allBlocks = bundles.flatMap((bundle) => bundle.scheduleBlocks);
  const allSessions = bundles.flatMap((bundle) => bundle.sessions);
  const allProgress = bundles.flatMap((bundle) => bundle.progress);
  const totalTasks = plans.flatMap((plan) => plan.content.weeks.flatMap((week) => week.tasks)).length;
  const overview = buildExecutionOverview({ today, blocks: allBlocks, sessions: allSessions, progress: allProgress, totalTasks });
  const progressByPlan = new Map(bundles.map((bundle) => {
    const tasks = bundle.plan.content.weeks.flatMap((week) => week.tasks);
    const complete = new Set(bundle.progress.filter((item) => item.completed).map((item) => item.task_id));
    return [bundle.plan.id, tasks.length ? complete.size / tasks.length * 100 : 0];
  }));

  const todayItems: TodayTaskItem[] = bundles.flatMap((bundle) => {
    const tasks = new Map(bundle.plan.content.weeks.flatMap((week) => week.tasks.map((task) => [task.id, task] as const)));
    const completed = new Set(bundle.progress.filter((item) => item.completed).map((item) => item.task_id));
    const notes = new Map(bundle.notes.map((note) => [note.task_id, note.content]));
    return bundle.scheduleBlocks
      .filter((block) => block.scheduled_date <= through && (!completed.has(block.task_id) || block.scheduled_date === today))
      .flatMap((block) => {
        const task = tasks.get(block.task_id);
        return task ? [{ blockId: block.id, planId: bundle.plan.id, taskId: task.id, planTitle: bundle.plan.content.title, taskTitle: task.title, deliverable: task.deliverable, scheduledDate: block.scheduled_date, plannedMinutes: block.planned_minutes, completed: completed.has(task.id), note: notes.get(task.id) ?? "" }] : [];
      });
  });

  const greeting = new Intl.DateTimeFormat("zh-CN", { month: "long", day: "numeric", weekday: "long" }).format(new Date());
  const completion = overview.totalTasks ? Math.round(overview.completedTasks / overview.totalTasks * 100) : 0;

  return (
    <div className="dashboard-page execution-dashboard">
      <section className="page-heading">
        <div><span className="eyebrow">{greeting}</span><h1>{user.name}，今天完成哪一步？</h1><p>先处理逾期，再推进今天的学习时段。</p></div>
        <Link href="/plans/new" className="button button-primary"><Plus size={17} />创建学习计划</Link>
      </section>

      <section className="stat-strip" aria-label="本周真实学习统计">
        <div className="stat-item"><span className="stat-icon green"><Clock3 size={19} /></span><div><strong>{overview.actualMinutesThisWeek}</strong><small>本周实际分钟</small></div></div>
        <div className="stat-item"><span className="stat-icon coral"><CheckCircle2 size={19} /></span><div><strong>{completion}%</strong><small>计划任务完成率</small></div></div>
        <div className="stat-item"><span className="stat-icon yellow"><AlertCircle size={19} /></span><div><strong>{overview.overdueBlocks}</strong><small>逾期学习时段</small></div></div>
        <div className="stat-item"><span className="stat-icon ink"><Flame size={19} /></span><div><strong>{overview.streakDays}</strong><small>连续学习天数</small></div></div>
      </section>

      <div className="execution-layout">
        <main><TodayWorkspace initialItems={todayItems} today={today} /></main>
        <aside className="week-pace">
          <span className="eyebrow">WEEKLY PACE</span><h2>本周节奏</h2>
          <div className="pace-value"><strong>{overview.actualMinutesThisWeek}</strong><span>/ {overview.plannedMinutesThisWeek || 0} 分钟</span></div>
          <div className="pace-track"><i style={{ width: `${overview.plannedMinutesThisWeek ? Math.min(100, overview.actualMinutesThisWeek / overview.plannedMinutesThisWeek * 100) : 0}%` }} /></div>
          <p>{overview.plannedMinutesThisWeek ? "实际投入来自专注计时和手动补录。" : "本周还没有排期，可从日历添加学习时段。"}</p>
          <Link href="/calendar" className="button button-secondary">打开学习日历 <ArrowRight size={15} /></Link>
        </aside>
      </div>

      {plans.length > 0 && <section className="section-block dashboard-plans"><div className="section-heading"><div><h2>进行中的计划</h2><p>快速返回完整路线</p></div><Link href="/plans" className="text-link">查看全部 <ArrowRight size={15} /></Link></div><div className="plan-grid">{plans.slice(0, 3).map((plan) => <PlanCard key={plan.id} plan={plan} progress={progressByPlan.get(plan.id) ?? 0} />)}</div></section>}
    </div>
  );
}
