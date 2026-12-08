import { describe, expect, it } from "vitest";
import { runSimulation } from "@/lib/simulation";
import { createSimulationStore } from "@/lib/storage";
import { toRawForm, validateInput, type RawForm } from "@/lib/validate";

const raw: RawForm = {
  city: " Recife ",
  state: "PE",
  establishmentType: "parking",
  usableSpots: "2",
  budget: "30000",
  targetMonths: "36",
  plugInVisitsPerDay: "10",
  totalKw: "14",
  demandOrigin: "measured",
  powerOrigin: "confirmed",
};

function requireValid(form: RawForm) {
  const result = validateInput(form);
  if (!result.ok) throw new Error(JSON.stringify(result.errors));
  return result.value;
}

describe("simulation by establishment", () => {
  it("keeps the establishment and evidence when reopening a projection", () => {
    const entries = new Map<string, string>();
    const storage = { getItem: (key: string) => entries.get(key) ?? null, setItem: entries.set.bind(entries) };
    const input = requireValid(raw);
    const outcome = runSimulation(input);
    const saved = createSimulationStore(storage).save(outcome.input, outcome.assumptions);
    const opened = createSimulationStore(storage).get(saved.id);
    expect(opened?.input).toMatchObject({
      establishment: { city: "Recife", state: "PE", type: "parking" },
      demandOrigin: "measured",
      powerOrigin: "confirmed",
    });
    expect(requireValid(toRawForm(opened!.input))).toEqual(input);
    expect(outcome.comparison[0].scenarios[1].evaluation.result?.monthlyBalance).toBeCloseTo(346);
  });

  it("keeps the recorded estimate but provides a sales target without projecting sales", () => {
    const input = requireValid({
      ...raw, city: "Jaboatão dos Guararapes", demandOrigin: "estimated", totalKw: "",
    });
    const outcome = runSimulation(input);
    const [twoPoints] = outcome.comparison;
    expect(outcome.input.plugInVisitsPerDay).toBe(10);
    expect(outcome.input.powerOrigin).toBeUndefined();
    expect(twoPoints.requiredSessionsPerMonth).toBe(129);
    expect(twoPoints.scenarios[1].evaluation).toMatchObject({
      result: null,
      flags: expect.arrayContaining(["needs_demand_measurement", "needs_electrical_check"]),
    });
  });

  it("requires origins for new numeric entries and accepts a measured zero", () => {
    const result = validateInput({ ...raw, demandOrigin: "", powerOrigin: "" });
    expect(result).toMatchObject({
      ok: false,
      errors: { demandOrigin: expect.any(String), powerOrigin: expect.any(String) },
    });
    const input = requireValid({ ...raw, plugInVisitsPerDay: "0" });
    expect(runSimulation(input).comparison[0].scenarios[1].evaluation.result?.monthlyBalance).toBe(-410);
  });

  it("reopens legacy values that were saved before tracking origins", () => {
    const input = {
      usableSpots: 2, budget: 30_000, targetMonths: 36, plugInVisitsPerDay: 10, totalKw: 14,
    };
    expect(requireValid(toRawForm(input))).toEqual(input);
    expect(runSimulation(input).comparison[0].scenarios[1].evaluation.result?.monthlyBalance).toBeCloseTo(346);
  });
});
