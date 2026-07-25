import type { PlanChangeSummary, StudyPlan, StudyTask } from "@/lib/schemas";

function taskMap(plan: StudyPlan) {
  return new Map(plan.weeks.flatMap((week) => week.tasks.map((task) => [task.id, task] as const)));
}

function totalHours(plan: StudyPlan) {
  return plan.weeks.flatMap((week) => week.tasks).reduce((sum, task) => sum + task.hours, 0);
}

function changed(before: StudyTask, after: StudyTask) {
  return before.title !== after.title || before.description !== after.description ||
    before.deliverable !== after.deliverable || before.hours !== after.hours;
}

export function summarizePlanChanges(before: StudyPlan, after: StudyPlan): PlanChangeSummary {
  const previous = taskMap(before);
  const next = taskMap(after);
  const items: PlanChangeSummary["items"] = [];

  for (const [id, task] of next) {
    const old = previous.get(id);
    if (!old) items.push({ type: "added", taskId: id, title: task.title, detail: `新增 ${task.hours} 小时任务` });
    else if (changed(old, task)) items.push({
      type: "changed",
      taskId: id,
      title: task.title,
      detail: old.hours === task.hours ? "内容或交付物已调整" : `${old.hours}h → ${task.hours}h`,
    });
  }
  for (const [id, task] of previous) {
    if (!next.has(id)) items.push({ type: "removed", taskId: id, title: task.title, detail: `移除 ${task.hours} 小时任务` });
  }

  return {
    added: items.filter((item) => item.type === "added").length,
    removed: items.filter((item) => item.type === "removed").length,
    changed: items.filter((item) => item.type === "changed").length,
    totalHoursBefore: totalHours(before),
    totalHoursAfter: totalHours(after),
    items,
  };
}

export function assertSafeAdjustment(
  before: StudyPlan,
  after: StudyPlan,
  completedTaskIds: Set<string>,
  currentWeek: number,
) {
  for (const week of before.weeks.filter((item) => item.week < currentWeek)) {
    const proposed = after.weeks.find((item) => item.week === week.week);
    if (!proposed || JSON.stringify(proposed) !== JSON.stringify(week)) {
      throw new Error(`AI 草案修改了已经过去的第 ${week.week} 周，请重新生成`);
    }
  }

  const proposedTasks = taskMap(after);
  const currentTasks = taskMap(before);
  for (const taskId of completedTaskIds) {
    const current = currentTasks.get(taskId);
    const proposed = proposedTasks.get(taskId);
    if (current && (!proposed || JSON.stringify(proposed) !== JSON.stringify(current))) {
      throw new Error("AI 草案修改了已完成任务，请重新生成");
    }
  }
}
