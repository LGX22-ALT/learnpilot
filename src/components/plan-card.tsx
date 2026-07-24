import Link from "next/link";
import { ArrowUpRight, CalendarDays, Clock3 } from "lucide-react";
import type { PlanRecord } from "@/lib/schemas";
import { ProgressRing } from "@/components/progress-ring";

export function PlanCard({ plan, progress }: { plan: PlanRecord; progress: number }) {
  const currentWeek = Math.min(
    plan.input.durationWeeks,
    Math.max(1, Math.ceil((new Date(plan.updated_at).getTime() - new Date(`${plan.input.startDate}T00:00:00`).getTime()) / 604_800_000) + 1),
  );

  return (
    <article className="plan-card">
      <div className="plan-card-head">
        <span className="plan-status">进行中</span>
        <ProgressRing value={progress} size={62} />
      </div>
      <div className="plan-card-body">
        <p className="plan-kicker">第 {currentWeek} / {plan.input.durationWeeks} 周</p>
        <h3>{plan.content.title}</h3>
        <p>{plan.content.outcome}</p>
      </div>
      <div className="plan-meta">
        <span><CalendarDays size={15} />{plan.input.durationWeeks} 周</span>
        <span><Clock3 size={15} />{plan.input.weeklyHours}h / 周</span>
      </div>
      <Link className="plan-link" href={`/plans/${plan.id}`} aria-label={`打开 ${plan.content.title}`}>
        查看计划 <ArrowUpRight size={16} />
      </Link>
    </article>
  );
}
