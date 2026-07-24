import { describe, expect, it } from "vitest";
import { demoInput } from "@/lib/demo-data";
import { calculateStudySchedule } from "@/lib/schedule";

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
