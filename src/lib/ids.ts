import type { StudyPlan } from "@/lib/schemas";

export function assignTaskIds(plan: StudyPlan, previous?: StudyPlan): StudyPlan {
  const previousIds = new Map<string, string>();

  previous?.weeks.forEach((week) => {
    week.tasks.forEach((task) => {
      previousIds.set(`${week.week}:${task.title.trim().toLowerCase()}`, task.id);
    });
  });

  return {
    ...plan,
    weeks: plan.weeks.map((week) => ({
      ...week,
      tasks: week.tasks.map((task) => ({
        ...task,
        id:
          previousIds.get(`${week.week}:${task.title.trim().toLowerCase()}`) ??
          crypto.randomUUID(),
      })),
    })),
  };
}
