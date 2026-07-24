import { createHmac, timingSafeEqual } from "node:crypto";

const COOKIE_NAME = "learnpilot_access";

function safeEqual(left: string, right: string) {
  const leftBuffer = Buffer.from(left);
  const rightBuffer = Buffer.from(right);
  return leftBuffer.length === rightBuffer.length && timingSafeEqual(leftBuffer, rightBuffer);
}

export function verifyAccessCode(input: string, expected: string) {
  return safeEqual(input, expected);
}

export function createAccessToken(secret: string, now = Date.now()) {
  const expiresAt = now + 24 * 60 * 60 * 1000;
  const payload = String(expiresAt);
  const signature = createHmac("sha256", secret).update(payload).digest("base64url");
  return `${payload}.${signature}`;
}

export function verifyAccessToken(token: string | undefined, secret: string, now = Date.now()) {
  if (!token) return false;
  const [expiresAt, signature] = token.split(".");
  if (!expiresAt || !signature || Number(expiresAt) <= now) return false;
  const expected = createHmac("sha256", secret).update(expiresAt).digest("base64url");
  return safeEqual(signature, expected);
}

export const accessCookie = {
  name: COOKIE_NAME,
  options: {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax" as const,
    path: "/",
    maxAge: 24 * 60 * 60,
  },
};
