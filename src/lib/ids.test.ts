import { describe, expect, it } from "vitest";
import { demoPlan } from "@/lib/demo-data";
import { assignTaskIds } from "@/lib/ids";

describe("assignTaskIds", () => {
  it("retains stable ids for tasks whose title and week are unchanged", () => {
    const updated = structuredClone(demoPlan);
    updated.weeks[0].tasks[0].description = "updated description";
    updated.weeks[0].tasks[0].id = "new";
    expect(assignTaskIds(updated, demoPlan).weeks[0].tasks[0].id).toBe("demo-1-a");
  });

  it("replaces model-provided ids on newly added tasks", () => {
    const updated = structuredClone(demoPlan);
    updated.weeks[0].tasks.push({
      id: "invented-by-model",
      title: "new task",
      description: "new task description",
      hours: 1,
      deliverable: "new output",
    });
    expect(assignTaskIds(updated, demoPlan).weeks[0].tasks.at(-1)?.id).toBe("00000000-0000-4000-8000-000000000000");
  });
});
