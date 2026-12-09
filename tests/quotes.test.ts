import { describe, expect, it } from "vitest";
import { listQuotes, recordQuote, saveQuoteRevision, updatePendingQuote } from "@/lib/quote-store";
import { comparableCost, isCompleteQuote, validateQuote, type QuoteDraft } from "@/lib/quotes";
import { createSimulationReport } from "@/lib/report";
import { runSimulation } from "@/lib/simulation";
import { createSimulationStore } from "@/lib/storage";
import type { ValidForm } from "@/lib/validate";

const input: ValidForm = {
  usableSpots: 4,
  budget: 50_000,
  targetMonths: 36,
  plugInVisitsPerDay: 10,
  demandOrigin: "measured",
  totalKw: 28,
  powerOrigin: "confirmed",
};

function setup(points = 2) {
  const data = new Map<string, string>();
  const storage = {
    get length() { return data.size; },
    key: (index: number) => [...data.keys()][index] ?? null,
    getItem: (key: string) => data.get(key) ?? null,
    setItem: (key: string, value: string) => { data.set(key, value); },
  };
  const store = createSimulationStore(storage);
  const outcome = runSimulation(input);
  const saved = store.save(input, outcome.assumptions, createSimulationReport(outcome, points));
  return { store, storage, saved, outcome };
}

function terms(overrides: Partial<QuoteDraft> = {}) {
  const parsed = validateQuote({ provider: "Fornecedor A", installation: "23.000", monthlyFixed: "160,00", scope: "Mesmo escopo", ...overrides });
  if ("error" in parsed) throw new Error(parsed.error);
  return parsed.value;
}

describe("quote comparison and revisions", () => {
  it("reproduces the guide's costs over 36 months", () => {
    const { storage, saved } = setup();
    const a = recordQuote(storage, saved.id, terms());
    const b = recordQuote(storage, saved.id, terms({ provider: "Fornecedor B", installation: "25000", monthlyFixed: "90" }));

    expect(listQuotes(storage, saved.id)).toHaveLength(2);
    if (!isCompleteQuote(a) || !isCompleteQuote(b)) throw new Error("Propostas incompletas");
    expect(comparableCost(a)).toBe(28_760);
    expect(comparableCost(b)).toBe(28_240);
  });

  it("applies the quote to its original scale in a new version", () => {
    const { store, storage, saved, outcome } = setup(4);
    const quote = recordQuote(storage, saved.id, terms());
    const revision = saveQuoteRevision(storage, saved.id, quote.id);
    const recalculated = runSimulation(revision.input, revision.assumptions);
    expect(revision.previousVersionId).toBe(saved.id);
    expect(revision.report?.points).toBe(4);
    expect(revision.input.quote).toMatchObject({ id: quote.id, provider: "Fornecedor A", points: 4 });
    expect(revision.report?.capex).toBe(23_000);
    expect(revision.report?.scenarios[1].projection?.monthlyBalance).toBeCloseTo(596);
    expect(recalculated.comparison[0]).toEqual(outcome.comparison[0]);
    expect(store.get(saved.id)).toEqual(saved);
    expect(saveQuoteRevision(storage, saved.id, quote.id).id).toBe(revision.id);
  });

  it("keeps missing costs pending and accepts an explicit zero", () => {
    const { storage, saved, store } = setup();
    const missing = recordQuote(storage, saved.id, terms({ monthlyFixed: "" }));
    const zero = recordQuote(storage, saved.id, terms({ monthlyFixed: "0" }));
    expect(isCompleteQuote(missing)).toBe(false);
    expect(isCompleteQuote(zero)).toBe(true);
    expect(() => saveQuoteRevision(storage, saved.id, missing.id)).toThrow("Confirme os custos");
    const completed = updatePendingQuote(storage, saved.id, missing.id, terms());
    expect(completed.id).toBe(missing.id);
    expect(saveQuoteRevision(storage, saved.id, missing.id).input.quote?.monthlyFixedCost).toBe(160);
    expect(() => updatePendingQuote(storage, saved.id, missing.id, terms())).toThrow("pendente");
    const other = store.save(input);
    expect(listQuotes(storage, other.id)).toEqual([]);
    expect(() => saveQuoteRevision(storage, other.id, zero.id)).toThrow("versão");
    expect(validateQuote({ provider: "Fornecedor A", installation: "-1", monthlyFixed: "", scope: "" })).toHaveProperty("error");
  });
});
