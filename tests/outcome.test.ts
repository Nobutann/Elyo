import { describe, expect, it } from "vitest";
import { parseOutcome } from "@/lib/outcome";

const valid = {
  establishmentId: "3f2b8c1e-0000-4000-8000-000000000000",
  operator: "Operador Teste",
  decision: "advance",
  reason: "Atende os critérios",
};

describe("parseOutcome", () => {
  it("aceita um desfecho completo e apara os textos", () => {
    expect(parseOutcome({ ...valid, operator: "  Operador Teste  " })).toEqual(valid);
  });

  it.each(["establishmentId", "operator", "reason"])("recusa %s em branco", (key) => {
    expect(parseOutcome({ ...valid, [key]: "  " })).toBeNull();
  });

  it("recusa decisão fora da lista", () => {
    expect(parseOutcome({ ...valid, decision: "talvez" })).toBeNull();
  });

  it.each([null, "texto", {}])("recusa corpo inválido: %j", (body) => {
    expect(parseOutcome(body)).toBeNull();
  });
});