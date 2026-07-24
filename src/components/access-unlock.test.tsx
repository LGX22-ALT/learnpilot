import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it, vi } from "vitest";
import { AccessUnlock } from "@/components/access-unlock";

describe("AccessUnlock", () => {
  afterEach(() => vi.restoreAllMocks());

  it("shows a validation error then unlocks with the accepted code", async () => {
    const fetchMock = vi.spyOn(globalThis, "fetch")
      .mockResolvedValueOnce(new Response(JSON.stringify({ unlocked: false })))
      .mockResolvedValueOnce(new Response(JSON.stringify({ error: "访问码不正确" }), { status: 401 }))
      .mockResolvedValueOnce(new Response(JSON.stringify({ unlocked: true })));
    const onChange = vi.fn();
    const user = userEvent.setup();
    render(<AccessUnlock onChange={onChange} />);

    const input = await screen.findByLabelText("演示访问码");
    await user.type(input, "wrong");
    await user.click(screen.getByRole("button", { name: "解锁" }));
    expect(await screen.findByText("访问码不正确")).toBeInTheDocument();

    await user.clear(input);
    await user.type(input, "correct-code");
    await user.click(screen.getByRole("button", { name: "解锁" }));
    await waitFor(() => expect(screen.getByText("AI 生成权限已解锁")).toBeInTheDocument());
    expect(fetchMock).toHaveBeenCalledTimes(3);
    expect(onChange).toHaveBeenLastCalledWith(true);
  });
});
