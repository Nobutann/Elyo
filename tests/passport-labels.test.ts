import { describe, expect, it } from "vitest";
import { passportFields } from "@/lib/passport";
import {
  dimensionLabels,
  fieldLabels,
  formatPointValue,
  nextStepLabels,
  reasonLabels,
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

  it("tem rótulo em português para cada motivo do próximo passo", () => {
    const reasons = [
      "owner_not_interested",
      "no_available_power",
      "operator_criterion_not_met",
      "outside_service_region",
      "invoice_missing",
      "tariff_group_unknown",
      "owner_interest_unknown",
      "consent_unknown",
      "consent_denied",
      "power_unknown",
      "power_estimated",
      "security_unknown",
      "operator_criterion_estimated",
      "critical_data_known",
    ];
    expect(Object.keys(reasonLabels).sort()).toEqual([...reasons].sort());
    for (const reason of reasons) {
      expect(reasonLabels[reason as keyof typeof reasonLabels]).not.toBe("");
    }
    expect(reasonLabels.outside_service_region).toBe(
      "fora da região atendida nesta etapa",
    );
  });

  it("tem rótulo para todo campo do Passaporte", () => {
    const missing = Object.values(passportFields)
      .flat()
      .filter((field) => fieldLabels(field) === field);
    expect(missing).toEqual([]);
  });

  it("não usa termos a evitar nos rótulos do próximo passo", () => {
    const text = JSON.stringify([nextStepLabels, reasonLabels]).toLowerCase();
    for (const term of ["viável", "inviab", "aprovado", "score", "nota", "payback"]) {
      expect(text).not.toContain(term);
    }
  });

  it("eletropostos são os publicados na cidade", () => {
    expect(fieldLabels("nearbyChargers")).toBe("Eletropostos publicados na cidade");
  });

  it("formata valores sem confundir zero com ausência", () => {
    expect(formatPointValue(null)).toBe("Sem informação");
    expect(formatPointValue(0)).toBe("0");
    expect(formatPointValue(true)).toBe("Sim");
    expect(formatPointValue(false)).toBe("Não");
    expect(formatPointValue("B3")).toBe("B3");
  });
});
