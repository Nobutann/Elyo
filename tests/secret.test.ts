import { describe, expect, it } from "vitest";
import { createSecret, sameSecret } from "@/lib/secret";

describe("secret", () => {
  it("compara segredos sem aceitar vazio ou ausente", () => {
    expect(sameSecret("abc", "abc")).toBe(true);
    expect(sameSecret("abc", "abd")).toBe(false);
    expect(sameSecret("abc", "abcd")).toBe(false);
    expect(sameSecret(null, "abc")).toBe(false);
    expect(sameSecret("", "")).toBe(false);
  });

  it("gera segredos longos e diferentes", () => {
    const a = createSecret();
    expect(a).toMatch(/^[A-Za-z0-9_-]{43}$/);
    expect(createSecret()).not.toBe(a);
  });
});
