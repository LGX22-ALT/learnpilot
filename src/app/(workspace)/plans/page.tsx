import Link from "next/link";
import { Plus } from "lucide-react";
import { PlanDirectory } from "@/components/plan-directory";
import { requireUser } from "@/lib/auth";
import { getPlanBundle, listPlans } from "@/lib/data";

export const metadata = { title: "我的计划" };

export default async function PlansPage() {
  const user = await requireUser();
  const plans = await listPlans(user.id);
  const bundles = await Promise.all(plans.map((plan) => getPlanBundle(plan.id, user.id)));
  const progress = new Map(bundles.filter((item) => item !== null).map((bundle) => {
    const tasks = bundle.plan.content.weeks.flatMap((week) => week.tasks);
    const completed = new Set(bundle.progress.filter((item) => item.completed).map((item) => item.task_id));
    return [bundle.plan.id, tasks.length ? completed.size / tasks.length * 100 : 0];
  }));

  return <div className="plans-page">
    <section className="page-heading"><div><span className="eyebrow">PLAN LIBRARY</span><h1>我的学习计划</h1><p>查找、筛选并继续已有路线。</p></div><Link href="/plans/new" className="button button-primary"><Plus size={17} />创建计划</Link></section>
    <PlanDirectory items={plans.map((plan) => ({ plan, progress: progress.get(plan.id) ?? 0 }))} />
  </div>;
}
