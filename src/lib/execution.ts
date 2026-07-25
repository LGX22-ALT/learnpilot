import type {
  ExecutionOverview,
  ScheduleBlock,
  StudySession,
  TaskProgress,
} from "@/lib/schemas";

export function getWeekRange(date: string) {
  const current = new Date(`${date}T00:00:00.000Z`);
  const mondayOffset = (current.getUTCDay() + 6) % 7;
  const start = new Date(current);
  start.setUTCDate(current.getUTCDate() - mondayOffset);
  const end = new Date(start);
  end.setUTCDate(start.getUTCDate() + 6);
  return { start: start.toISOString().slice(0, 10), end: end.toISOString().slice(0, 10) };
}

export function calculateStreak(sessionDates: string[], today: string) {
  const dates = new Set(sessionDates);
  const cursor = new Date(`${today}T00:00:00.000Z`);
  if (!dates.has(today)) cursor.setUTCDate(cursor.getUTCDate() - 1);
  let streak = 0;
  while (dates.has(cursor.toISOString().slice(0, 10))) {
    streak += 1;
    cursor.setUTCDate(cursor.getUTCDate() - 1);
  }
  return streak;
}

export function buildExecutionOverview(options: {
  today: string;
  blocks: ScheduleBlock[];
  sessions: StudySession[];
  progress: TaskProgress[];
  totalTasks: number;
}): ExecutionOverview {
  const { start, end } = getWeekRange(options.today);
  const completed = new Set(options.progress.filter((item) => item.completed).map((item) => item.task_id));
  return {
    plannedMinutesThisWeek: options.blocks
      .filter((block) => block.scheduled_date >= start && block.scheduled_date <= end)
      .reduce((sum, block) => sum + block.planned_minutes, 0),
    actualMinutesThisWeek: options.sessions
      .filter((session) => session.session_date >= start && session.session_date <= end)
      .reduce((sum, session) => sum + session.duration_minutes, 0),
    completedTasks: completed.size,
    totalTasks: options.totalTasks,
    overdueBlocks: options.blocks.filter(
      (block) => block.scheduled_date < options.today && !completed.has(block.task_id),
    ).length,
    streakDays: calculateStreak(options.sessions.map((session) => session.session_date), options.today),
  };
}
