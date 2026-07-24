import { describe, expect, it } from "vitest";
import { createAccessToken, verifyAccessCode, verifyAccessToken } from "@/lib/access";

describe("access tokens", () => {
  const secret = "a-secure-test-secret-that-is-long-enough";
  const now = Date.parse("2026-07-24T10:00:00Z");

  it("accepts a valid signed token before expiry", () => {
    const token = createAccessToken(secret, now);
    expect(verifyAccessToken(token, secret, now + 1_000)).toBe(true);
  });

  it("rejects expired, modified, and wrongly signed tokens", () => {
    const token = createAccessToken(secret, now);
    expect(verifyAccessToken(token, secret, now + 86_400_001)).toBe(false);
    expect(verifyAccessToken(`${token}x`, secret, now)).toBe(false);
    expect(verifyAccessToken(token, `${secret}x`, now)).toBe(false);
  });

  it("compares access codes without accepting near matches", () => {
    expect(verifyAccessCode("open-sesame", "open-sesame")).toBe(true);
    expect(verifyAccessCode("open-sesamf", "open-sesame")).toBe(false);
  });
});
