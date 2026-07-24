import Link from "next/link";
import { ArrowRight, BookOpenCheck, CalendarRange, Clock3, Plus, Sparkles } from "lucide-react";
import { PlanCard } from "@/components/plan-card";
import { requireUser } from "@/lib/auth";
import { getPlanBundle, listPlans } from "@/lib/data";

export const metadata = { title: "学习概览" };

export default async function DashboardPage() {
  const user = await requireUser();
  const plans = await listPlans(user.id);
  const bundles = await Promise.all(plans.map((plan) => getPlanBundle(plan.id, user.id)));
  const progress = new Map(
    bundles.filter(Boolean).map((bundle) => {
      const tasks = bundle!.plan.content.weeks.flatMap((week) => week.tasks);
      const complete = bundle!.progress.filter((item) => item.completed).length;
      return [bundle!.plan.id, tasks.length ? (complete / tasks.length) * 100 : 0];
    }),
  );
  const totalWeeks = plans.reduce((sum, plan) => sum + plan.input.durationWeeks, 0);
  const totalHours = plans.reduce((sum, plan) => sum + plan.input.durationWeeks * plan.input.weeklyHours, 0);
  const greeting = new Intl.DateTimeFormat("zh-CN", { weekday: "long" }).format(new Date());

  return (
    <div className="dashboard-page">
      <section className="page-heading">
        <div><span className="eyebrow">{greeting}</span><h1>{user.name}，今天从哪一步继续？</h1></div>
        <Link href="/plans/new" className="button button-primary"><Plus size={17} />创建学习计划</Link>
      </section>

      <section className="stat-strip" aria-label="学习统计">
        <div className="stat-item"><span className="stat-icon green"><BookOpenCheck size={19} /></span><div><strong>{plans.length}</strong><small>进行中计划</small></div></div>
        <div className="stat-item"><span className="stat-icon coral"><CalendarRange size={19} /></span><div><strong>{totalWeeks}</strong><small>规划学习周</small></div></div>
        <div className="stat-item"><span className="stat-icon yellow"><Clock3 size={19} /></span><div><strong>{totalHours}</strong><small>目标投入小时</small></div></div>
        <div className="stat-item"><span className="stat-icon ink"><Sparkles size={19} /></span><div><strong>{plans.reduce((sum, plan) => sum + plan.current_revision, 0)}</strong><small>计划迭代版本</small></div></div>
      </section>

      <section id="plans" className="section-block">
        <div className="section-heading"><div><h2>我的学习路线</h2><p>按最近更新时间排列</p></div>{plans.length > 0 && <Link href="/plans/new" className="text-link">新建 <ArrowRight size={15} /></Link>}</div>
        {plans.length ? (
          <div className="plan-grid">
            {plans.map((plan) => <PlanCard key={plan.id} plan={plan} progress={progress.get(plan.id) ?? 0} />)}
          </div>
        ) : (
          <div className="empty-state">
            <span className="empty-icon"><Sparkles size={24} /></span>
            <h3>还没有学习路线</h3>
            <p>从一个明确目标开始。</p>
            <Link href="/plans/new" className="button button-primary"><Plus size={16} />创建第一份计划</Link>
          </div>
        )}
      </section>

      {plans.length > 0 && (
        <section id="recent" className="section-block recent-section">
          <div className="section-heading"><div><h2>最近更新</h2><p>计划与版本动态</p></div></div>
          <div className="activity-list">
            {plans.slice(0, 5).map((plan) => (
              <Link href={`/plans/${plan.id}`} className="activity-row" key={plan.id}>
                <span className="activity-dot" />
                <div><strong>{plan.content.title}</strong><small>版本 {plan.current_revision} · {new Intl.DateTimeFormat("zh-CN", { month: "short", day: "numeric", hour: "2-digit", minute: "2-digit" }).format(new Date(plan.updated_at))}</small></div>
                <ArrowRight size={16} />
              </Link>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
