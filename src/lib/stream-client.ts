import type { PlanStreamEvent } from "@/lib/ai";

export async function readPlanStream(
  response: Response,
  onEvent: (event: PlanStreamEvent) => void,
) {
  if (!response.ok) {
    const contentType = response.headers.get("content-type") ?? "";
    const message = contentType.includes("application/json")
      ? ((await response.json()) as { error?: string }).error
      : await response.text();
    throw new Error(message || "请求失败");
  }
  if (!response.body) throw new Error("服务器未返回数据流");

  const reader = response.body.getReader();
  const decoder = new TextDecoder();
  let buffer = "";

  while (true) {
    const { value, done } = await reader.read();
    buffer += decoder.decode(value, { stream: !done });
    const lines = buffer.split("\n");
    buffer = lines.pop() ?? "";

    for (const line of lines) {
      if (line.trim()) onEvent(JSON.parse(line) as PlanStreamEvent);
    }
    if (done) break;
  }

  if (buffer.trim()) onEvent(JSON.parse(buffer) as PlanStreamEvent);
}
