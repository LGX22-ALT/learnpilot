import { describe, expect, it } from "vitest";
import { demoInput } from "@/lib/demo-data";
import { demoPlan } from "@/lib/demo-data";
import { buildInitialScheduleBlocks, calculateStudySchedule } from "@/lib/schedule";

describe("calculateStudySchedule", () => {
  it("creates one bounded schedule entry per requested week", () => {
    const result = calculateStudySchedule(demoInput);
    expect(result).toHaveLength(demoInput.durationWeeks);
    expect(result[0]).toMatchObject({
      week: 1,
      start: demoInput.startDate,
      targetHours: demoInput.weeklyHours,
      studyDays: ["周一", "周三", "周六"],
    });
    expect(result[0].focusHours + result[0].reviewHours).toBe(demoInput.weeklyHours);
  });

  it("moves each week forward by seven days", () => {
    const result = calculateStudySchedule({ ...demoInput, durationWeeks: 2 });
    expect(new Date(result[1].start).getTime() - new Date(result[0].start).getTime()).toBe(604_800_000);
  });
});

describe("buildInitialScheduleBlocks", () => {
  it("splits task hours into blocks no longer than 90 minutes", () => {
    const blocks = buildInitialScheduleBlocks(demoInput, demoPlan);
    const firstTask = blocks.filter((block) => block.taskId === demoPlan.weeks[0].tasks[0].id);
    expect(firstTask.map((block) => block.plannedMinutes)).toEqual([90, 90]);
    expect(blocks.every((block) => block.plannedMinutes <= 90)).toBe(true);
  });

  it("only schedules work on configured weekdays", () => {
    const blocks = buildInitialScheduleBlocks(demoInput, demoPlan);
    expect(blocks.every((block) => demoInput.availableDays.includes(new Date(`${block.scheduledDate}T00:00:00.000Z`).getUTCDay()))).toBe(true);
  });
});
