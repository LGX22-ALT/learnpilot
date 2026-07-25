import { describe, expect, it } from "vitest";
import { buildIcs } from "@/lib/ics";

describe("buildIcs", () => {
  it("creates all-day events and escapes calendar text", () => {
    const result = buildIcs([{ id: "block-1", date: "2026-07-25", plannedMinutes: 50, taskTitle: "API, RLS; 验证", planTitle: "全栈\n路线", url: "https://example.com/plans/1" }]);
    expect(result).toContain("DTSTART;VALUE=DATE:20260725");
    expect(result).toContain("DTEND;VALUE=DATE:20260726");
    expect(result).toContain("SUMMARY:API\\, RLS\\; 验证");
    expect(result).toContain("全栈\\n路线");
    expect(result.endsWith("\r\n")).toBe(true);
  });
});
