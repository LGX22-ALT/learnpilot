import { describe, expect, it } from "vitest";
import { extractJson, isCapabilityError } from "@/lib/json";

describe("compatible JSON parsing", () => {
  it("extracts an object from a markdown fence", () => {
    expect(extractJson("answer:\n```json\n{\"ok\":true}\n```" )).toEqual({ ok: true });
  });

  it("recognizes provider capability failures without masking auth failures", () => {
    expect(isCapabilityError(new Error("tool calling is unsupported"))).toBe(true);
    expect(isCapabilityError(new Error("invalid api key"))).toBe(false);
  });
});
