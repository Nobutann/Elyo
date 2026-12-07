import { describe, it, expect } from "vitest";
import { formatBRL, formatMonths, flagLabel, requiredSessionsPerMonth, requiredAdoption, compareScales } from "@/lib/results";

describe("formatBRL", () => {
  it("rounds money only for display", () => {
    expect(formatBRL(345.9999999999999)).toBe("R$ 346");
    expect(formatBRL(12455.999999999996)).toBe("R$ 12.456");
  });

  it("keeps the minus sign for losses", () => {
    expect(formatBRL(-158)).toBe("-R$ 158");
  });
});

describe("formatMonths", () => {
  it("shows one decimal place", () => {
    expect(formatMonths(69.36416184971101)).toBe("69,4 meses");
  });

  it("shows 'sem retorno' for null", () => {
    expect(formatMonths(null)).toBe("sem retorno");
  });
});

describe("flagLabel", () => {
  it("translates every flag to a Portuguese label", () => {
    expect(flagLabel("over_budget")).toBe("Fora do orçamento");
    expect(flagLabel("over_target")).toBe("Fora da meta de retorno");
    expect(flagLabel("needs_demand_measurement")).toBe("Precisa medir demanda");
    expect(flagLabel("needs_electrical_check")).toBe("Precisa confirmar capacidade elétrica");
  });
});

describe("requiredSessionsPerMonth", () => {
  it("rounds up: 4.27 sessions/day over 30 days is 129", () => {
    expect(requiredSessionsPerMonth(4.272486772486773, 30)).toBe(129);
  });

  it("does not round up because of floating point noise", () => {
    expect(requiredSessionsPerMonth(3.0000000000000004, 30)).toBe(90);
  });
});

describe("requiredAdoption", () => {
  it("is 43% for 129 sessions/month and 10 visits/day over 30 days", () => {
    expect(requiredAdoption(129, 10, 30)).toBeCloseTo(0.43, 2);
  });

  it("is null when visits are unknown or zero", () => {
    expect(requiredAdoption(129, null, 30)).toBeNull();
    expect(requiredAdoption(129, 0, 30)).toBeNull();
  });
});

describe("compareScales", () => {
  const yard = {
    plugInVisitsPerDay: 10 as number | null,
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
    budget: 30000,
    usableSpots: 2,
    targetMonths: 36,
  };

  it("returns 4 scales with 3 scenarios each", () => {
    const r = compareScales(yard);
    expect(r.map((s) => s.points)).toEqual([2, 4, 8, 10]);
    r.forEach((s) => expect(s.scenarios).toHaveLength(3));
  });

  it("reproduces the guide's balances for 2 points (-158 / 346 / 1102)", () => {
    const two = compareScales(yard)[0];
    const balances = two.scenarios.map((s) => s.evaluation.result?.monthlyBalance);
    expect(balances[0]).toBeCloseTo(-158, 0);
    expect(balances[1]).toBeCloseTo(346, 0);
    expect(balances[2]).toBeCloseTo(1102, 0);
  });

  it("gives 129 sessions/month and 43% adoption for 2 points", () => {
    const two = compareScales(yard)[0];
    expect(two.capex).toBe(24000);
    expect(two.requiredSessionsPerMonth).toBe(129);
    expect(two.requiredAdoption).toBeCloseTo(0.43, 2);
  });

  it("blocks scales above the usable spots", () => {
    const eight = compareScales(yard)[2];
    expect(eight.scenarios[1].evaluation.flags).toContain("not_enough_spots");
  });

  it("without visit data: no projections, but the target is still shown", () => {
    const two = compareScales({ ...yard, plugInVisitsPerDay: null })[0];
    two.scenarios.forEach((s) => expect(s.evaluation.result).toBeNull());
    expect(two.requiredSessionsPerMonth).toBe(129);
    expect(two.requiredAdoption).toBeNull();
  });
});