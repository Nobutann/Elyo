import { describe, expect, it } from "vitest";
import { recommendNextStep } from "@/lib/passport";
import { samplePassport } from "@/lib/passport-sample";
import { applyPassportUpdate } from "@/lib/passport-update";

const power = {
  field: "availablePower",
  value: "75,5",
  status: "documented",
  source: "Vistoria",
};

describe("applyPassportUpdate", () => {
  it("grava número com vírgula, status e fonte", () => {
    const result = applyPassportUpdate(samplePassport, power);

    expect(result?.technical_energy.availablePower).toEqual({
      value: 75.5,
      status: "documented",
      source: "Vistoria",
    });
  });

  it("muda o próximo passo quando o dado que faltava chega", () => {
    const invoice = { field: "invoice", value: "Recebida", status: "documented", source: "E-mail" };
    const withInvoice = applyPassportUpdate(samplePassport, invoice);
    const complete = applyPassportUpdate(withInvoice!, power);

    expect(recommendNextStep(withInvoice!).step).toBe("inspect");
    expect(recommendNextStep(complete!).step).toBe("advance");
  });

  it("converte sim e não em booleano", () => {
    const result = applyPassportUpdate(samplePassport, {
      ...power,
      field: "ownerInterest",
      value: "no",
    });

    expect(result?.commercial_readiness.ownerInterest.value).toBe(false);
  });

  it("limpa valor e fonte quando o status é desconhecido", () => {
    const result = applyPassportUpdate(samplePassport, {
      ...power,
      field: "spots",
      status: "unknown",
    });

    expect(result?.technology_use.spots).toEqual({
      value: null,
      status: "unknown",
      source: null,
    });
  });

  it.each([
    { ...power, field: "inexistente" },
    { ...power, status: "certo" },
    { ...power, value: "" },
    { ...power, value: "-1" },
    { ...power, value: "abc" },
    { ...power, source: "  " },
    { ...power, field: "spots", value: "2,5" },
    { ...power, field: "ownerInterest", value: "talvez" },
    null,
  ])("recusa atualização inválida: %j", (update) => {
    expect(applyPassportUpdate(samplePassport, update)).toBeNull();
  });
});