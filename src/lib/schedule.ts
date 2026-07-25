import type { PlanInput, ScheduleBlockDraft, StudyPlan } from "@/lib/schemas";

const dayNames = ["周日", "周一", "周二", "周三", "周四", "周五", "周六"];

function formatDate(date: Date) {
  return new Intl.DateTimeFormat("zh-CN", {
    month: "2-digit",
    day: "2-digit",
  }).format(date);
}

function formatIsoDate(date: Date) {
  return `${date.getUTCFullYear()}-${String(date.getUTCMonth() + 1).padStart(2, "0")}-${String(date.getUTCDate()).padStart(2, "0")}`;
}

function parseDate(value: string) {
  return new Date(`${value}T00:00:00.000Z`);
}

function addDays(value: Date, days: number) {
  const next = new Date(value);
  next.setUTCDate(next.getUTCDate() + days);
  return next;
}

export interface ScheduleWeek {
  week: number;
  start: string;
  end: string;
  dateRange: string;
  targetHours: number;
  studyDays: string[];
  focusHours: number;
  reviewHours: number;
}

export function calculateStudySchedule(input: PlanInput): ScheduleWeek[] {
  const start = parseDate(input.startDate);
  const reviewHours = Math.max(0.5, Math.round(input.weeklyHours * 0.2 * 10) / 10);
  const focusHours = Math.round((input.weeklyHours - reviewHours) * 10) / 10;
  const studyDays = [...input.availableDays].sort().map((day) => dayNames[day]);

  return Array.from({ length: input.durationWeeks }, (_, index) => {
    const weekStart = new Date(start);
    weekStart.setUTCDate(start.getUTCDate() + index * 7);
    const weekEnd = addDays(weekStart, 6);

    return {
      week: index + 1,
      start: formatIsoDate(weekStart),
      end: formatIsoDate(weekEnd),
      dateRange: `${formatDate(weekStart)} - ${formatDate(weekEnd)}`,
      targetHours: input.weeklyHours,
      studyDays,
      focusHours,
      reviewHours,
    };
  });
}

export function buildInitialScheduleBlocks(
  input: PlanInput,
  plan: StudyPlan,
  maxBlockMinutes = 90,
): ScheduleBlockDraft[] {
  const start = parseDate(input.startDate);
  const allowedDays = new Set(input.availableDays);

  return plan.weeks.flatMap((week) => {
    const weekStart = addDays(start, (week.week - 1) * 7);
    const availableDates = Array.from({ length: 7 }, (_, offset) => addDays(weekStart, offset))
      .filter((date) => allowedDays.has(date.getUTCDay()));
    let dateIndex = 0;

    return week.tasks.flatMap((task) => {
      let remaining = Math.max(1, Math.round(task.hours * 60));
      const blocks: ScheduleBlockDraft[] = [];
      while (remaining > 0) {
        const plannedMinutes = Math.min(maxBlockMinutes, remaining);
        blocks.push({
          taskId: task.id,
          scheduledDate: formatIsoDate(availableDates[dateIndex % availableDates.length]),
          plannedMinutes,
        });
        remaining -= plannedMinutes;
        dateIndex += 1;
      }
      return blocks;
    });
  });
}
