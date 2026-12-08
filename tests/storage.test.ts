import { describe, it, expect, beforeEach } from "vitest";
import {
  createSimulationStore,
  type KeyValueStorage,
} from "@/lib/storage";
import type { ValidForm } from "@/lib/validate";
import { defaultAssumptions } from "@/lib/defaults";

function memoryStorage(): KeyValueStorage {
  const data = new Map<string, string>();
  return {
    getItem: (k) => data.get(k) ?? null,
    setItem: (k, v) => void data.set(k, v),
  };
}

const input: ValidForm = {
  usableSpots: 2,
  budget: 30000,
  targetMonths: 36,
  plugInVisitsPerDay: 10,
  totalKw: 14,
};

describe("simulation store", () => {
  let storage: KeyValueStorage;
  beforeEach(() => {
    storage = memoryStorage();
  });

  it("starts empty", () => {
    expect(createSimulationStore(storage).list()).toEqual([]);
  });

  it("saves and gets a simulation back", () => {
    const store = createSimulationStore(storage);
    const saved = store.save(input);
    expect(saved.input).toEqual(input);
    expect(saved.engineVersion).toBe("1");
    expect(store.get(saved.id)).toEqual(saved);
  });

  it("keeps null fields as null", () => {
    const store = createSimulationStore(storage);
    const saved = store.save({ ...input, plugInVisitsPerDay: null, totalKw: null });
    expect(store.get(saved.id)?.input.plugInVisitsPerDay).toBeNull();
    expect(store.get(saved.id)?.input.totalKw).toBeNull();
  });

  it("preserves the price source and the assumptions used when a simulation is reopened", () => {
    const inputWithReference: ValidForm = {
      ...input,
      pricing: {
        pricePerKwh: 1.5,
        activationFee: 0,
        reference: {
          id: "veneza-jato",
          station: "Veneza Jato",
          publisher: "Vatts",
          url: "https://vatts.com.br/eletropostos/pe/recife/veneza-jato/",
          pricePerKwh: 1.5,
          activationFee: null,
          collectedAt: "2026-12-08T12:00:00Z",
          publishedDate: null,
        },
      },
    };
    const assumptions = { ...defaultAssumptions, energyAndFeesPerKwh: 1.25 };
    const saved = createSimulationStore(storage).save(inputWithReference, assumptions);
    const opened = createSimulationStore(storage).get(saved.id);
    expect(opened?.input.pricing).toEqual(inputWithReference.pricing);
    expect(opened?.assumptions?.energyAndFeesPerKwh).toBe(1.25);
  });

  it("lists newest first and never overwrites older versions", () => {
    const store = createSimulationStore(storage);
    const a = store.save(input);
    const b = store.save({ ...input, budget: 18000 });
    const ids = store.list().map((s) => s.id);
    expect(ids).toEqual([b.id, a.id]);
    expect(store.get(a.id)?.input.budget).toBe(30000);
  });

  it("returns null for an unknown id", () => {
    expect(createSimulationStore(storage).get("nope")).toBeNull();
  });

  it("recovers from corrupted JSON instead of throwing", () => {
    storage.setItem("elyo:simulations", "{not json");
    expect(createSimulationStore(storage).list()).toEqual([]);
  });

  it("ignores stored data that is not a list", () => {
    storage.setItem("elyo:simulations", JSON.stringify({ a: 1 }));
    expect(createSimulationStore(storage).list()).toEqual([]);
  });
});
