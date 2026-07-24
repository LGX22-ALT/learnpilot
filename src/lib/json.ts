export function extractJson(text: string) {
  const fenced = text.match(/```(?:json)?\s*([\s\S]*?)```/i)?.[1];
  const candidate = (fenced ?? text).trim();
  const first = candidate.indexOf("{");
  const last = candidate.lastIndexOf("}");
  if (first === -1 || last === -1 || last <= first) throw new Error("模型未返回 JSON 对象");
  return JSON.parse(candidate.slice(first, last + 1)) as unknown;
}

export function isCapabilityError(error: unknown) {
  const message = error instanceof Error ? error.message.toLowerCase() : String(error).toLowerCase();
  return ["tool", "function", "response_format", "json_schema", "structured", "unsupported", "not support"].some((term) => message.includes(term));
}
