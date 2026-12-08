import { describe, expect, it } from "vitest";
import { runSimulation } from "@/lib/simulation";
import type { ValidForm } from "@/lib/validate";
import { assessViability } from "@/lib/viability";

const input: ValidForm = {
  usableSpots: 2,
  budget: 30_000,
  targetMonths: 36,
  plugInVisitsPerDay: 10,
  demandOrigin: "measured",
  totalKw: 14,
  powerOrigin: "confirmed",
  accessCondition: "available",
};

function assess(changes: Partial<ValidForm> = {}, index = 0) {
  const outcome = runSimulation({ ...input, ...changes });
  const scale = outcome.comparison[index];
  const [space, electricity, demand, economics] = assessViability(outcome.input, scale, outcome.assumptions);
  return { scale, space, electricity, demand, economics };
}

describe("preliminary viability by scale", () => {
  it("explains the financial adjustment when the other dimensions are compatible", () => {
    const { space, electricity, demand, economics } = assess();
    expect(space.status).toBe("compatible");
    expect(electricity.status).toBe("compatible");
    expect(demand.status).toBe("compatible");
    expect(economics.status).toBe("adjustment");
    expect(economics.reason).toContain("supera a meta");
  });

  it("blocks all financial scenarios for a scale without enough usable parking spaces", () => {
    const { scale, space, economics } = assess({}, 1);
    expect(scale.points).toBe(4);
    expect(scale.requiredSessionsPerMonth).toBeNull();
    expect(scale.scenarios.every(({ evaluation }) =>
      evaluation.result === null && evaluation.flags.includes("not_enough_spots"))).toBe(true);
    expect(space.status).toBe("adjustment");
    expect(economics.reason).toContain("falta de vagas");
  });

  it("assesses incomplete evidence independently", () => {
    const { space, electricity, demand, economics } = assess({
      accessCondition: undefined,
      totalKw: null,
      powerOrigin: undefined,
      demandOrigin: "estimated",
    });
    expect([space.status, electricity.status, demand.status, economics.status]).toEqual([
      "pending", "pending", "pending", "pending",
    ]);
    expect(electricity.reason).toContain("14 kW");
    expect(demand.reason).toContain("projeção de vendas está pendente");
  });

  it("keeps access and electrical restrictions visible with a favorable financial projection", () => {
    const { space, electricity, economics } = assess({
      accessCondition: "restricted",
      totalKw: 7,
      plugInVisitsPerDay: 50,
    });
    expect(space.status).toBe("adjustment");
    expect(electricity.status).toBe("adjustment");
    expect(economics.status).toBe("compatible");
  });

  it("flags a target that exceeds the measured traffic and estimated turnover", () => {
    const { demand } = assess({ plugInVisitsPerDay: 2 });
    expect(demand.status).toBe("adjustment");
    expect(demand.reason).toContain("limite é de 60");
  });
});
