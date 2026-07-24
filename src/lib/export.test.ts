import { describe, expect, it } from "vitest";
import { demoInput, demoPlan, demoProgress } from "@/lib/demo-data";
import { planToMarkdown } from "@/lib/export";

describe("planToMarkdown", () => {
  it("exports metadata, tasks, completion state, and risks", () => {
    const result = planToMarkdown(demoPlan, demoInput, demoProgress);
    expect(result).toContain(`# ${demoPlan.title}`);
    expect(result).toContain("- [x] **框架与工程基础：概念验证**");
    expect(result).toContain("## 风险与应对");
    expect(result).toContain("由 LearnPilot 生成");
  });
});
