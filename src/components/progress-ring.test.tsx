import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { ProgressRing } from "@/components/progress-ring";

describe("ProgressRing", () => {
  it("rounds and announces the bounded progress", () => {
    render(<ProgressRing value={72.6} />);
    expect(screen.getByRole("img", { name: "完成进度 73%" })).toHaveTextContent("73%");
  });
});
