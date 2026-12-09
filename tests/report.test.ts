import { describe, expect, it } from "vitest";
import { createSimulationReport, reportForSavedSimulation } from "@/lib/report";
import { runSimulation } from "@/lib/simulation";
import { createSimulationStore } from "@/lib/storage";
import type { ValidForm } from "@/lib/validate";

const input: ValidForm = {
  establishment: { city: "Recife", state: "PE", type: "parking" },
  usableSpots: 4,
  budget: 60_000,
  targetMonths: 36,
  plugInVisitsPerDay: 10,
  demandOrigin: "measured",
  totalKw: 28,
  powerOrigin: "confirmed",
  accessCondition: "available",
  pricing: {
    pricePerKwh: 2,
    activationFee: 0,
    reference: {
      id: "kgmlan-recife",
      station: "Kgmlan Recife",
      publisher: "Vatts",
      url: "https://vatts.com.br/eletropostos/pe/recife/kgmlan-recife/",
      pricePerKwh: 2,
      activationFee: null,
      collectedAt: "2026-12-08T12:00:00Z",
      publishedDate: null,
    },
  },
};

function memoryStore() {
  const entries = new Map<string, string>();
  return createSimulationStore({
    getItem: (key) => entries.get(key) ?? null,
    setItem: (key, value) => { entries.set(key, value); },
  });
}

describe("operator report", () => {
  it("reopens the saved scale, figures, assessments and public source", () => {
    const store = memoryStore();
    const outcome = runSimulation(input);
    const report = createSimulationReport(outcome, 4);
    const { id } = store.save(input, outcome.assumptions, report);
    const saved = store.get(id)!;

    expect(report.points).toBe(4);
    expect(report.scenarios[1].projection?.monthlyBalance).toBeCloseTo(302);
    expect(report.assessment).toHaveLength(4);
    expect(reportForSavedSimulation(saved)).toEqual(report);
    expect(saved.input.pricing?.reference?.station).toBe("Kgmlan Recife");
    expect(reportForSavedSimulation({ ...saved, input: { ...input, budget: 1 } })).toEqual(report);
  });

  it("preserves the blocked and pending scenarios without projected finances", () => {
    const outcome = runSimulation({ ...input, demandOrigin: "estimated" });
    const blocked = createSimulationReport(outcome, 8);
    const pending = createSimulationReport(outcome, 4);

    expect(blocked.blocked).toBe(true);
    expect(blocked.requiredSessionsPerMonth).toBeNull();
    expect(blocked.scenarios.every(({ projection }) => projection === null)).toBe(true);
    expect(pending.blocked).toBe(false);
    expect(pending.requiredSessionsPerMonth).toBeGreaterThan(0);
    expect(pending.scenarios.every(({ projection }) => projection === null)).toBe(true);
  });

  it("reconstructs a legacy report with its stored assumptions and the initial scale", () => {
    const outcome = runSimulation(input);
    const saved = memoryStore().save(input, { ...outcome.assumptions, daysOpen: 22 });
    const report = reportForSavedSimulation(saved);
    expect(saved.report).toBeUndefined();
    expect(report.points).toBe(2);
    expect(report.scenarios[1].projection?.monthlyBalance).toBeCloseTo(302.8);
  });
});
