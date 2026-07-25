import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it } from "vitest";
import { FocusStartButton, FocusTimerProvider } from "@/components/focus-timer";

describe("FocusTimerProvider", () => {
  beforeEach(() => localStorage.clear());

  it("starts a 25 minute timer for a task", async () => {
    const user = userEvent.setup();
    render(<FocusTimerProvider><FocusStartButton task={{ planId: "p", taskId: "t", title: "完成原型", planTitle: "全栈路线" }} /></FocusTimerProvider>);
    await user.click(screen.getByRole("button", { name: /开始专注/ }));
    await user.click(screen.getByRole("button", { name: /25/ }));
    expect(screen.getByText("25:00")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "暂停计时" })).toBeInTheDocument();
  });
});
