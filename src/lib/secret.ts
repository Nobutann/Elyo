import { randomBytes, timingSafeEqual } from "node:crypto";

export function createSecret(): string {
  return randomBytes(32).toString("base64url");
}

export function sameSecret(expected: string | null | undefined, received: string): boolean {
  if (!expected || !received) return false;
  const a = Buffer.from(expected);
  const b = Buffer.from(received);
  return a.length === b.length && timingSafeEqual(a, b);
}
