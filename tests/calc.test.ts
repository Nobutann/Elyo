import { describe, it, expect } from "vitest";
import { marginPerSession, fixedCosts, monthlyBalance, paybackMonths, maxInvestment, sessionsPerDayForTarget, baseCapex, simulate, powerPerCar, energyPerSession, demandPerDay, servedSessionsPerDay, evaluateScenario } from "@/lib/calc";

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

describe("paybackMonths", () => {
  it("is 69.4 months for R$ 24k and R$ 346/month", () => {
    expect(paybackMonths({ capex: 24000, monthlyBalance: 346 })).toBeCloseTo(69.4, 1);
  });

  it("is 21.8 months for R$ 24k and R$ 1,102/month", () => {
    expect(paybackMonths({ capex: 24000, monthlyBalance: 1102 })).toBeCloseTo(21.8, 1);
  });

  it("is 49.9 months for R$ 42k and R$ 842/month", () => {
    expect(paybackMonths({ capex: 42000, monthlyBalance: 842 })).toBeCloseTo(49.9, 1);
  });

  it("returns null when the balance is negative", () => {
    expect(paybackMonths({ capex: 24000, monthlyBalance: -158 })).toBeNull();
  });

  it("returns null when the balance is zero", () => {
    expect(paybackMonths({ capex: 24000, monthlyBalance: 0 })).toBeNull();
  });
});

describe("maxInvestment", () => {
  it("is R$ 12,456 for R$ 346/month and a 36-month target", () => {
    expect(maxInvestment({ monthlyBalance: 346, targetMonths: 36 })).toBeCloseTo(12456, 2);
  });

  it("is R$ 30,600 for R$ 850/month and a 36-month target", () => {
    expect(maxInvestment({ monthlyBalance: 850, targetMonths: 36 })).toBeCloseTo(30600, 2);
  });

  it("is 0 when the balance is negative", () => {
    expect(maxInvestment({ monthlyBalance: -158, targetMonths: 36 })).toBe(0);
  });

  it("is 0 when the balance is zero", () => {
    expect(maxInvestment({ monthlyBalance: 0, targetMonths: 36 })).toBe(0);
  });
});

describe("sessionsPerDayForTarget", () => {
  const base = { margin: 8.4, daysOpen: 30, lostParkingMargin: 0 };

  it("is 4.27 for 2 points and a 36-month target", () => {
    const result = sessionsPerDayForTarget({
      ...base,
      fixedCosts: 410,
      capex: 24000,
      targetMonths: 36,
    });
    expect(result).toBeCloseTo(4.27, 2);
  });

  it("is 5.60 for a 24-month target", () => {
    const result = sessionsPerDayForTarget({
      ...base,
      fixedCosts: 410,
      capex: 24000,
      targetMonths: 24,
    });
    expect(result).toBeCloseTo(5.6, 2);
  });

  it("is 3.21 for a 60-month target", () => {
    const result = sessionsPerDayForTarget({
      ...base,
      fixedCosts: 410,
      capex: 24000,
      targetMonths: 60,
    });
    expect(result).toBeCloseTo(3.21, 2);
  });

  it("is 1.63 at operational break-even (no capex)", () => {
    const result = sessionsPerDayForTarget({ ...base, fixedCosts: 410 });
    expect(result).toBeCloseTo(1.63, 2);
  });

  it("is 7.29 for 4 points and a 36-month target", () => {
    const result = sessionsPerDayForTarget({
      ...base,
      fixedCosts: 670,
      capex: 42000,
      targetMonths: 36,
    });
    expect(result).toBeCloseTo(7.29, 2);
  });
});

describe("baseCapex", () => {
  it("follows R$ 6k + R$ 9k per point", () => {
    expect(baseCapex(2)).toBe(24000);
    expect(baseCapex(4)).toBe(42000);
    expect(baseCapex(8)).toBe(78000);
    expect(baseCapex(10)).toBe(96000);
  });
});

describe("simulate (demand funnel)", () => {
  const yard = {
    plugInVisitsPerDay: 10,
    hoursOpen: 12,
    hoursPerVisit: 2,
    daysOpen: 30,
    desiredKwh: 12,
    vehicleKw: 11,
    pointKw: 7,
    totalKw: 14,
    pricePerKwh: 1.8,
    energyAndFeesPerKwh: 1.1,
    fixedPerSite: 150,
    fixedPerPoint: 130,
    lostParkingMargin: 0,
  };

  it.each([
    { adoption: 0.1, balance: -158, payback: null },
    { adoption: 0.3, balance: 346, payback: 69.4 },
    { adoption: 0.6, balance: 1102, payback: 21.8 },
  ])("2 points at $adoption adoption", ({ adoption, balance, payback }) => {
    const r = simulate({ ...yard, points: 2, adoption });
    expect(r.monthlyBalance).toBeCloseTo(balance, 0);
    if (payback === null) expect(r.paybackMonths).toBeNull();
    else expect(r.paybackMonths).toBeCloseTo(payback, 1);
  });

  it("same demand of 5 sessions/day: 2 points give 850, 4 points give 590", () => {
    const demand = { ...yard, plugInVisitsPerDay: 25, adoption: 0.2 };
    expect(simulate({ ...demand, points: 2 }).monthlyBalance).toBeCloseTo(850, 0);
    expect(
      simulate({ ...demand, points: 4, totalKw: 28 }).monthlyBalance,
    ).toBeCloseTo(590, 0);
  });

  it("4 points on only 14 kW drop to 7 kWh per session and a balance of 65", () => {
    const demand = { ...yard, plugInVisitsPerDay: 25, adoption: 0.2 };
    const r = simulate({ ...demand, points: 4 });
    expect(r.kwhPerSession).toBeCloseTo(7, 2);
    expect(r.monthlyBalance).toBeCloseTo(65, 0);
  });
  
  it("uses a quoted capex when provided", () => {
    const r = simulate({ ...yard, points: 2, adoption: 0.3, capex: 30000 });
    expect(r.capex).toBe(30000);
    expect(r.paybackMonths).toBeCloseTo(86.7, 1);
  });

  it("has zero revenue and balance -410 when demand is zero", () => {
    const r = simulate({ ...yard, points: 2, adoption: 0 });
    expect(r.monthlyBalance).toBeCloseTo(-410, 0);
  });
});

describe("powerPerCar", () => {
  it("is limited by the point when the vehicle and the site allow more", () => {
    expect(
      powerPerCar({ vehicleKw: 11, pointKw: 7, totalKw: 14, simultaneousCars: 2 }),
    ).toBe(7);
  });

  it("is limited by shared site power", () => {
    expect(
      powerPerCar({ vehicleKw: 11, pointKw: 7, totalKw: 14, simultaneousCars: 4 }),
    ).toBeCloseTo(3.5, 2);
  });

  it("is limited by the vehicle", () => {
    expect(
      powerPerCar({ vehicleKw: 3.7, pointKw: 7, totalKw: 14, simultaneousCars: 2 }),
    ).toBeCloseTo(3.7, 2);
  });
});

describe("energyPerSession", () => {
  it("is 12 kWh when 7 kW for 2 h allows up to 14 kWh", () => {
    expect(
      energyPerSession({ desiredKwh: 12, powerPerCarKw: 7, hoursPerVisit: 2 }),
    ).toBe(12);
  });

  it("is capped at 7 kWh with 3.5 kW for 2 h", () => {
    expect(
      energyPerSession({ desiredKwh: 12, powerPerCarKw: 3.5, hoursPerVisit: 2 }),
    ).toBeCloseTo(7, 2);
  });

  it("is capped by the vehicle at 7.4 kWh with 3.7 kW for 2 h", () => {
    expect(
      energyPerSession({ desiredKwh: 12, powerPerCarKw: 3.7, hoursPerVisit: 2 }),
    ).toBeCloseTo(7.4, 2);
  });
});

describe("demandPerDay", () => {
  it("is 1, 3 and 6 for 10 visits with 10%, 30% and 60% adoption", () => {
    expect(demandPerDay({ plugInVisitsPerDay: 10, adoption: 0.1 })).toBeCloseTo(1, 2);
    expect(demandPerDay({ plugInVisitsPerDay: 10, adoption: 0.3 })).toBeCloseTo(3, 2);
    expect(demandPerDay({ plugInVisitsPerDay: 10, adoption: 0.6 })).toBeCloseTo(6, 2);
  });

  it("is 0 when there are no visits", () => {
    expect(demandPerDay({ plugInVisitsPerDay: 0, adoption: 0.3 })).toBe(0);
  });
});

describe("servedSessionsPerDay", () => {
  const base = { points: 2, hoursOpen: 12, hoursPerVisit: 2 };

  it("serves all the demand when capacity is enough", () => {
    expect(servedSessionsPerDay({ ...base, demand: 3 })).toBeCloseTo(3, 2);
    expect(servedSessionsPerDay({ ...base, demand: 6 })).toBeCloseTo(6, 2);
  });

  it("is limited by capacity (2 points x 6 turns = 12)", () => {
    expect(servedSessionsPerDay({ ...base, demand: 20 })).toBe(12);
  });

  it("uses the integer part of turns per point", () => {
    expect(
      servedSessionsPerDay({ points: 1, hoursOpen: 12, hoursPerVisit: 5, demand: 10 }),
    ).toBe(2);
  });
});

describe("evaluateScenario", () => {
  const yard = {
    plugInVisitsPerDay: 10 as number | null,
    adoption: 0.3 as number | null,
    hoursOpen: 12,
    hoursPerVisit: 2,
    daysOpen: 30,
    desiredKwh: 12,
    vehicleKw: 11,
    pointKw: 7,
    totalKw: 14 as number | null,
    pricePerKwh: 1.8,
    energyAndFeesPerKwh: 1.1,
    fixedPerSite: 150,
    fixedPerPoint: 130,
    lostParkingMargin: 0,
    points: 2,
    budget: 30000,
    usableSpots: 2,
    targetMonths: 36,
  };

  it("flags over_budget when capex exceeds the budget", () => {
    const r = evaluateScenario({ ...yard, budget: 18000 });
    expect(r.flags).toContain("over_budget");
  });

  it("does not flag over_budget when capex fits", () => {
    const r = evaluateScenario(yard);
    expect(r.flags).not.toContain("over_budget");
  });

  it("flags not_enough_spots when points exceed usable spots", () => {
    const r = evaluateScenario({ ...yard, usableSpots: 1 });
    expect(r.flags).toContain("not_enough_spots");
  });

  it("flags no_payback when the balance is negative (10% adoption)", () => {
    const r = evaluateScenario({ ...yard, adoption: 0.1 });
    expect(r.flags).toContain("no_payback");
  });

  it("flags over_target when payback is 69.4 months for a 36-month target", () => {
    const r = evaluateScenario(yard);
    expect(r.flags).toContain("over_target");
  });

  it("does not flag over_target at 60% adoption (21.8 months)", () => {
    const r = evaluateScenario({ ...yard, adoption: 0.6 });
    expect(r.flags).not.toContain("over_target");
  });

  it("flags no_finite_target when the margin is zero or negative", () => {
    const r = evaluateScenario({ ...yard, pricePerKwh: 1.1 });
    expect(r.flags).toContain("no_finite_target");
  });

  it("without demand: no projection, asks for measurement, shows the target", () => {
    const r = evaluateScenario({ ...yard, plugInVisitsPerDay: null });
    expect(r.result).toBeNull();
    expect(r.flags).toContain("needs_demand_measurement");
    expect(r.requiredSessionsPerDay).toBeCloseTo(4.27, 2);
  });

  it("flags needs_electrical_check when available power is unknown", () => {
    const r = evaluateScenario({ ...yard, totalKw: null });
    expect(r.flags).toContain("needs_electrical_check");
  });
});