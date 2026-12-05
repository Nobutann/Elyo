import { describe, it, expect } from "vitest";
import { marginPerSession } from "@/lib/calc";

describe("marginPerSession", () => {
  it("returns R$ 8.40 for the study's base assumptions", () => {
    const result = marginPerSession({
      kwhPerSession: 12,
      pricePerKwh: 1.8,
      energyCostPerKwh: 1.0,
      variableFeePerKwh: 0.1,
    });
    expect(result).toBeCloseTo(8.4, 2);
  });

  it("is negative when price does not cover energy and fees", () => {
    const result = marginPerSession({
      kwhPerSession: 12,
      pricePerKwh: 1.0,
      energyCostPerKwh: 1.0,
      variableFeePerKwh: 0.1,
    });
    expect(result).toBeLessThan(0);
  });
});