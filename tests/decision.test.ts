import { describe, expect, it } from "vitest";
import { parseDecision } from "@/lib/decision";

const body = {
  operatorId: "op-1",
  accessKey: "chave",
  establishmentId: "local-1",
  decision: "advance",
  reason: "Boa localização",
};

describe("parseDecision", () => {
  it("aceita as quatro decisões com motivo", () => {
    for (const decision of ["advance", "request_data", "inspect", "discard"]) {
      expect(parseDecision({ ...body, decision })).toEqual({ ...body, decision });
    }
  });

  it("tira espaços do motivo", () => {
    expect(parseDecision({ ...body, reason: "  Boa localização " })?.reason).toBe("Boa localização");
  });

  it.each([
    { ...body, decision: "approve" },
    { ...body, reason: "  " },
    { ...body, operatorId: "" },
    { ...body, accessKey: "" },
    { ...body, establishmentId: 1 },
    { ...body, reason: "x".repeat(501) },
    null,
  ])("recusa decisão inválida: %j", (input) => {
    expect(parseDecision(input)).toBeNull();
  });
});
