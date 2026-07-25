import { describe, expect, it } from "vitest";
import { buildExecutionOverview, calculateStreak, getWeekRange } from "@/lib/execution";
import type { ScheduleBlock, StudySession } from "@/lib/schemas";

const block = (id: string, date: string, taskId: string): ScheduleBlock => ({ id, user_id: "u", plan_id: "p", task_id: taskId, scheduled_date: date, planned_minutes: 60, created_at: "", updated_at: "" });
const session = (id: string, date: string, minutes: number): StudySession => ({ id, user_id: "u", plan_id: "p", task_id: "t", session_date: date, duration_minutes: minutes, started_at: `${date}T00:00:00Z`, ended_at: `${date}T00:30:00Z`, note: "", created_at: "" });

describe("execution analytics", () => {
  it("calculates a Monday-to-Sunday range", () => {
    expect(getWeekRange("2026-07-25")).toEqual({ start: "2026-07-20", end: "2026-07-26" });
  });

  it("allows a streak to continue from yesterday", () => {
    expect(calculateStreak(["2026-07-22", "2026-07-23", "2026-07-24"], "2026-07-25")).toBe(3);
  });

  it("uses actual sessions and excludes completed overdue tasks", () => {
    const result = buildExecutionOverview({
      today: "2026-07-25",
      blocks: [block("b1", "2026-07-24", "done"), block("b2", "2026-07-23", "todo"), block("b3", "2026-07-25", "today")],
      sessions: [session("s1", "2026-07-24", 40), session("s2", "2026-07-25", 25)],
      progress: [{ plan_id: "p", task_id: "done", completed: true, completed_at: "2026-07-24T00:00:00Z" }],
      totalTasks: 3,
    });
    expect(result).toMatchObject({ plannedMinutesThisWeek: 180, actualMinutesThisWeek: 65, completedTasks: 1, overdueBlocks: 1 });
  });
});
