import { requireApiUser } from "@/lib/auth";
import { listPlans, listScheduleBlocks } from "@/lib/data";
import { errorResponse } from "@/lib/http";
import { buildIcs } from "@/lib/ics";

export async function GET(request: Request) {
  try {
    const user = await requireApiUser();
    const [plans, blocks] = await Promise.all([listPlans(user.id), listScheduleBlocks(user.id)]);
    const planMap = new Map(plans.map((plan) => [plan.id, plan]));
    const origin = process.env.NEXT_PUBLIC_SITE_URL || new URL(request.url).origin;
    const items = blocks.flatMap((block) => {
      const plan = planMap.get(block.plan_id);
      const task = plan?.content.weeks.flatMap((week) => week.tasks).find((item) => item.id === block.task_id);
      return plan && task ? [{ id: block.id, date: block.scheduled_date, plannedMinutes: block.planned_minutes, taskTitle: task.title, planTitle: plan.content.title, url: `${origin}/plans/${plan.id}` }] : [];
    });
    return new Response(buildIcs(items), {
      headers: {
        "Content-Type": "text/calendar; charset=utf-8",
        "Content-Disposition": "attachment; filename=learnpilot-calendar.ics",
        "Cache-Control": "private, no-store",
      },
    });
  } catch (error) {
    return errorResponse(error);
  }
}
