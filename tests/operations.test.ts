import { describe, expect, it } from "vitest";
import { readOperatingMonths, saveOperatingMonth } from "@/lib/operation-store";
import { actualAvailability, actualBalance, operatingBaseline, remainingCapital, validateMonthlyDraft, type MonthlyDraft } from "@/lib/operations";
import { createSimulationReport } from "@/lib/report";
import { importSessions, sessionColumns } from "@/lib/session-import";
import { runSimulation } from "@/lib/simulation";
import { createSimulationStore } from "@/lib/storage";
import type { ValidForm } from "@/lib/validate";

const input: ValidForm = {
  usableSpots: 2, budget: 30_000, targetMonths: 36,
  plugInVisitsPerDay: 10, demandOrigin: "measured", totalKw: 14, powerOrigin: "confirmed",
};
const draft: MonthlyDraft = {
  month: "2026-12", periodClosed: true, sessions: "75", soldKwh: "750", receipts: "1275",
  variableCosts: "862,50", fixedCosts: "460", hoursOpen: "300", hoursAvailable: "270",
};

function storage() {
  const records = new Map<string, string>();
  return {
    get length() { return records.size; },
    key: (index: number) => [...records.keys()][index] ?? null,
    getItem: (key: string) => records.get(key) ?? null,
    setItem: (key: string, value: string) => { records.set(key, value); },
  };
}

function totals(changes: Partial<MonthlyDraft> = {}) {
  const result = validateMonthlyDraft({ ...draft, ...changes });
  if ("error" in result) throw new Error(result.error);
  return result.value;
}

describe("post-installation comparison", () => {
  it("reproduces the guide's projected and realized indicators", () => {
    const outcome = runSimulation(input);
    const saved = createSimulationStore(storage()).save(input, outcome.assumptions, createSimulationReport(outcome, 2));
    const expected = operatingBaseline(saved).projection;
    if (!expected) throw new Error("Missing projection");
    expect(expected.monthly).toMatchObject({ sessions: 90, soldKwh: 1080, fixedCosts: 410 });
    expect(expected.monthly?.receipts).toBeCloseTo(1944);
    expect(expected.monthly?.variableCosts).toBeCloseTo(1188);
    expect(expected.monthlyBalance).toBeCloseTo(346);
    const actual = totals();
    expect(actualBalance(actual)).toBe(-47.5);
    expect(actualBalance(actual)! - expected.monthlyBalance).toBeCloseTo(-393.5);
    expect(actualAvailability(actual)).toBe(0.9);
    expect(remainingCapital(24_000, [actual])).toBe(24_047.5);
  });

  it("keeps unavailable inputs pending and partial months out of the capital calculation", () => {
    expect(actualBalance(totals({ receipts: "" }))).toBeNull();
    expect(actualAvailability(totals({ hoursOpen: "0", hoursAvailable: "0" }))).toBeNull();
    expect(remainingCapital(24_000, [totals({ periodClosed: false }), totals({ fixedCosts: "" })])).toBeNull();
    expect(remainingCapital(24_000, [totals(), totals({ month: "2027-01", receipts: "0", periodClosed: false })])).toBe(24_047.5);
    expect(validateMonthlyDraft({ ...draft, hoursAvailable: "301" })).toHaveProperty("error");
  });

  it("saves and revises a month only in its original projection", () => {
    const local = storage();
    const store = createSimulationStore(local);
    const saved = store.save(input);
    const another = store.save(input);
    const first = saveOperatingMonth(local, saved.id, totals(), null, null);

    expect(() => saveOperatingMonth(local, saved.id, totals(), null, null)).toThrow("já tem um registro");
    const revised = saveOperatingMonth(local, saved.id, totals({ receipts: "0" }), null, first.revisionId);
    expect(revised.receipts).toBe(0);
    expect(readOperatingMonths(local, saved.id)).toEqual([revised]);
    expect(readOperatingMonths(local, another.id)).toEqual([]);
    expect(store.get(saved.id)).toEqual(saved);
  });
});

describe("session CSV", () => {
  const header = sessionColumns.join(";");
  const paid = 'abc;"Ponto; A";2026-12-08T08:30:00-03:00;2026-12-08T09:00:00-03:00;12,5;22,50;0,50;0;repassado';
  const pending = "def;B;2026-12-08T09:00:00;2026-12-08T10:00:00;10;18;1;2;a_receber";
  const reversed = "ghi;B;2026-12-08T10:00:00;2026-12-08T11:00:00;9;16;1;16;estornado";

  it("deduplicates exact records and keeps amounts to receive separate", () => {
    const result = importSessions([header, paid, pending, paid, reversed].join("\r\n"), "sessões.csv", "2026-12");
    expect(result).toMatchObject({
      sessions: 2, soldKwh: 22.5, pendingReceipts: 16, uniqueSessions: 3,
      duplicates: 1, transactionFees: 2.5, refunds: 18,
    });
    expect(result).not.toHaveProperty("receipts");
  });

  it("rejects conflicting duplicate IDs and sessions from another month", () => {
    expect(() => importSessions([header, paid, pending.replace("def", "abc")].join("\n"), "sessões.csv", "2026-12"))
      .toThrow("dados diferentes");
    expect(() => importSessions([header, paid].join("\n"), "sessões.csv", "2027-01")).toThrow("fora do mês");
  });
});
