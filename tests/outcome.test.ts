import { describe, expect, it } from "vitest";
import { outcomeStatusLabels, parseOutcome } from "@/lib/outcome";

const valid = {
  establishmentId: "local-1",
  operatorId: "operador-1",
  status: "negotiating",
  reason: "",
};

describe("parseOutcome", () => {
  it("aceita os desfechos sem motivo, com motivo vazio virando null", () => {
    for (const status of ["negotiating", "agreement_closed", "installed"]) {
      expect(parseOutcome({ ...valid, status })).toEqual({ ...valid, status, reason: null });
    }
  });

  it("exige motivo quando não fechou", () => {
    expect(parseOutcome({ ...valid, status: "not_closed", reason: "  " })).toBeNull();
    expect(parseOutcome({ ...valid, status: "not_closed", reason: " Preço do aluguel " })).toEqual({
      ...valid,
      status: "not_closed",
      reason: "Preço do aluguel",
    });
  });

  it.each([
    { ...valid, status: "advance" },
    { ...valid, establishmentId: " " },
    { ...valid, operatorId: "" },
    { ...valid, reason: "x".repeat(501) },
    null,
    "texto",
  ])("recusa desfecho inválido: %j", (body) => {
    expect(parseOutcome(body)).toBeNull();
  });

  it("tem rótulo para os quatro desfechos", () => {
    expect(outcomeStatusLabels).toEqual({
      negotiating: "Em negociação",
      agreement_closed: "Acordo fechado",
      installed: "Ponto instalado",
      not_closed: "Não fechou",
    });
  });
});
