import { describe, expect, it } from "vitest";
import {
  dimensionLabels,
  fieldLabels,
  nextStepLabels,
  statusLabels,
} from "@/lib/passport-labels";

describe("passport-labels", () => {
  it("tem rótulo para as 6 dimensões", () => {
    expect(Object.keys(dimensionLabels)).toEqual([
      "territorial",
      "technical_energy",
      "technology_use",
      "operational_risk",
      "commercial_readiness",
      "operator_fit",
    ]);
  });

  it("tem rótulo e símbolo para os 4 status", () => {
    for (const status of [
      "documented",
      "declared",
      "estimated",
      "unknown",
    ] as const) {
      expect(statusLabels[status].text).not.toBe("");
      expect(statusLabels[status].symbol).not.toBe("");
    }
  });

  it("tem rótulo para os 4 próximos passos", () => {
    expect(Object.keys(nextStepLabels).sort()).toEqual([
      "advance",
      "discard",
      "inspect",
      "request_data",
    ]);
  });

  it("usa a chave como rótulo quando o campo não é conhecido", () => {
    expect(fieldLabels("invoice")).toBe("Fatura de energia");
    expect(fieldLabels("campoNovo")).toBe("campoNovo");
  });
});