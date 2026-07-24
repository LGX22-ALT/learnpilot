import type { PlanInput } from "@/lib/schemas";

const dayNames = ["周日", "周一", "周二", "周三", "周四", "周五", "周六"];

function formatDate(date: Date) {
  return new Intl.DateTimeFormat("zh-CN", {
    month: "2-digit",
    day: "2-digit",
  }).format(date);
}

function formatIsoDate(date: Date) {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;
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
  const start = new Date(`${input.startDate}T00:00:00`);
  const reviewHours = Math.max(0.5, Math.round(input.weeklyHours * 0.2 * 10) / 10);
  const focusHours = Math.round((input.weeklyHours - reviewHours) * 10) / 10;
  const studyDays = [...input.availableDays].sort().map((day) => dayNames[day]);

  return Array.from({ length: input.durationWeeks }, (_, index) => {
    const weekStart = new Date(start);
    weekStart.setDate(start.getDate() + index * 7);
    const weekEnd = new Date(weekStart);
    weekEnd.setDate(weekStart.getDate() + 6);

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
