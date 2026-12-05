import { describe, it, expect } from "vitest";
import { marginPerSession, fixedCosts, monthlyBalance } from "@/lib/calc";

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

describe("fixedCosts", () => {
  it("is R$ 410 for 2 points (150 per site + 130 per point)", () => {
    expect(
      fixedCosts({ points: 2, perSite: 150, perPoint: 130 }),
    ).toBe(410);
  });

  it("is R$ 670 for 4 points", () => {
    expect(
      fixedCosts({ points: 4, perSite: 150, perPoint: 130 }),
    ).toBe(670);
  });
});

describe("monthlyBalance", () => {
  const base = { margin: 8.4, daysOpen: 30, lostParkingMargin: 0 };

  it("is R$ 346 for 2 points and 3 sessions/day", () => {
    const result = monthlyBalance({
      ...base,
      sessionsPerDay: 3,
      fixedCosts: 410,
    });
    expect(result).toBeCloseTo(346, 2);
  });

  it("is R$ 842 for 4 points and 6 sessions/day", () => {
    const result = monthlyBalance({
      ...base,
      sessionsPerDay: 6,
      fixedCosts: 670,
    });
    expect(result).toBeCloseTo(842, 2);
  });

  it("is -R$ 158 for 2 points and 1 session/day", () => {
    const result = monthlyBalance({
      ...base,
      sessionsPerDay: 1,
      fixedCosts: 410,
    });
    expect(result).toBeCloseTo(-158, 2);
  });

  it("drops to R$ 46 when R$ 300/month of parking margin is lost", () => {
    const result = monthlyBalance({
      ...base,
      sessionsPerDay: 3,
      fixedCosts: 410,
      lostParkingMargin: 300,
    });
    expect(result).toBeCloseTo(46, 2);
  });
});