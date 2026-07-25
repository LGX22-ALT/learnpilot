import { describe, expect, it } from "vitest";
import { demoPlan } from "@/lib/demo-data";
import { assertSafeAdjustment, summarizePlanChanges } from "@/lib/plan-diff";

describe("plan adjustment safeguards", () => {
  it("summarizes changed task hours", () => {
    const next = structuredClone(demoPlan);
    next.weeks[3].tasks[0].hours = 4;
    const result = summarizePlanChanges(demoPlan, next);
    expect(result.changed).toBe(1);
    expect(result.totalHoursAfter).toBe(result.totalHoursBefore + 1);
  });

  it("rejects changes to completed tasks", () => {
    const next = structuredClone(demoPlan);
    next.weeks[0].tasks[0].description = "被改写";
    expect(() => assertSafeAdjustment(demoPlan, next, new Set([next.weeks[0].tasks[0].id]), 1)).toThrow("已完成任务");
  });

  it("rejects changes to past weeks", () => {
    const next = structuredClone(demoPlan);
    next.weeks[0].checkpoint = "被改写";
    expect(() => assertSafeAdjustment(demoPlan, next, new Set(), 2)).toThrow("已经过去");
  });
});
