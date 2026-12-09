import { afterEach, describe, expect, it, vi } from "vitest";
import { listOperatorFeedback, recordOperatorFeedback } from "@/lib/operator-feedback";
import { createSimulationStore } from "@/lib/storage";
import type { ValidForm } from "@/lib/validate";

const input: ValidForm = {
  usableSpots: 2,
  budget: 30_000,
  targetMonths: 36,
  plugInVisitsPerDay: null,
  totalKw: null,
};

function memoryStorage() {
  const data = new Map<string, string>();
  return {
    get length() { return data.size; },
    key: (index: number) => [...data.keys()][index] ?? null,
    getItem: (key: string) => data.get(key) ?? null,
    setItem: (key: string, value: string) => { data.set(key, value); },
  };
}

describe("operator feedback", () => {
  afterEach(() => vi.useRealTimers());

  it("records independent, dated returns on the reviewed version", () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date("2026-12-08T15:00:00Z"));
    const storage = memoryStorage();
    const store = createSimulationStore(storage);
    const reviewed = store.save(input);
    const revision = store.save({ ...input, budget: 35_000 }, undefined, undefined, reviewed.id);
    const earlier = recordOperatorFeedback(storage, reviewed.id, {
      decision: "more_information",
      reason: "  Enviar foto do quadro.  ",
      operator: " Operadora local ",
    });
    vi.setSystemTime(new Date("2026-12-08T16:00:00Z"));
    const latest = recordOperatorFeedback(storage, reviewed.id, {
      decision: "site_visit",
      reason: "Conferir a entrada com a equipe técnica.",
      operator: "",
    });

    expect(listOperatorFeedback(storage)).toEqual([latest, earlier]);
    expect(earlier).toMatchObject({
      simulationId: reviewed.id,
      createdAt: "2026-12-08T15:00:00.000Z",
      reason: "Enviar foto do quadro.",
      operator: "Operadora local",
    });
    expect(store.get(reviewed.id)).toEqual(reviewed);
    expect(store.get(revision.id)?.previousVersionId).toBe(reviewed.id);
    expect(listOperatorFeedback(storage).filter(({ simulationId }) => simulationId === revision.id)).toEqual([]);
  });

  it("rejects a missing version, a blank reason and an unknown decision", () => {
    const storage = memoryStorage();
    const draft = { decision: "site_visit", reason: "Verificar acesso.", operator: "" };
    expect(() => recordOperatorFeedback(storage, "absent", draft)).toThrow("versão");
    const { id } = createSimulationStore(storage).save(input);
    expect(() => recordOperatorFeedback(storage, id, { ...draft, reason: "  " })).toThrow("motivo");
    expect(() => recordOperatorFeedback(storage, id, { ...draft, decision: "toString" })).toThrow("decisão");
    expect(listOperatorFeedback(storage)).toEqual([]);
  });

  it("recovers from a malformed feedback record without hiding valid records", () => {
    const storage = memoryStorage();
    storage.setItem("elyo:operator-feedback:old", "{");
    const { id } = createSimulationStore(storage).save(input);
    const valid = recordOperatorFeedback(storage, id, {
      decision: "out_of_profile",
      reason: "Prazo fora do perfil atual.",
      operator: "",
    });
    expect(listOperatorFeedback(storage)).toEqual([valid]);
  });
});
