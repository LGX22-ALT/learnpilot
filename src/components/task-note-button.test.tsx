import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it, vi } from "vitest";
import { TaskNoteButton } from "@/components/task-note-button";

describe("TaskNoteButton", () => {
  afterEach(() => vi.restoreAllMocks());

  it("saves a task note", async () => {
    const fetchMock = vi.spyOn(globalThis, "fetch").mockResolvedValue(new Response(JSON.stringify({ content: "关键理解" }), { status: 200 }));
    const user = userEvent.setup();
    render(<TaskNoteButton planId="p" taskId="t" taskTitle="完成原型" />);
    await user.click(screen.getByRole("button", { name: /编辑笔记/ }));
    await user.type(screen.getByRole("textbox", { name: "任务笔记内容" }), "关键理解");
    await user.click(screen.getByRole("button", { name: "保存笔记" }));
    expect(fetchMock).toHaveBeenCalledWith("/api/plans/p/tasks/t/note", expect.objectContaining({ method: "PUT" }));
    expect(await screen.findByText("已保存")).toBeInTheDocument();
  });
});
