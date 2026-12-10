import { describe, expect, it } from "vitest";
import { parseCostEntry, totalCosts } from "@/lib/passport-costs";
import { costStageLabels } from "@/lib/passport-labels";

describe("parseCostEntry", () => {
  it("aceita etapa com tempo e custo", () => {
    expect(parseCostEntry({ stage: "collection", minutes: "45", amount: "12,50" })).toEqual({
      ok: true,
      value: { stage: "collection", minutes: 45, amount: 12.5 },
    });
  });

  it("vazio é null e zero é zero", () => {
    expect(parseCostEntry({ stage: "paid_data", minutes: "", amount: "0" })).toEqual({
      ok: true,
      value: { stage: "paid_data", minutes: null, amount: 0 },
    });
  });

  it.each([
    { stage: "outra", minutes: "10", amount: "" },
    { stage: "analysis", minutes: "", amount: "" },
    { stage: "analysis", minutes: "1,5", amount: "" },
    { stage: "analysis", minutes: "-3", amount: "" },
    { stage: "analysis", minutes: "", amount: "-1" },
    { stage: "analysis", minutes: "", amount: "abc" },
    null,
  ])("recusa entrada inválida: %j", (input) => {
    expect(parseCostEntry(input).ok).toBe(false);
  });

  it("tem rótulo para as 6 etapas", () => {
    expect(Object.values(costStageLabels)).toEqual([
      "Prospecção",
      "Coleta",
      "Análise",
      "Revisão do engenheiro",
      "Deslocamento",
      "Dados pagos",
    ]);
  });
});

describe("totalCosts", () => {
  it("soma tempo e custo ignorando vazios", () => {
    expect(
      totalCosts([
        { minutes: 30, amount: 10 },
        { minutes: null, amount: 25.5 },
        { minutes: 15, amount: null },
      ]),
    ).toEqual({ minutes: 45, amount: 35.5 });
  });

  it("sem registros o total é zero", () => {
    expect(totalCosts([])).toEqual({ minutes: 0, amount: 0 });
  });
});
