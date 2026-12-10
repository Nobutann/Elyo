import { describe, expect, it } from "vitest";
import { recommendNextStep, type Passport } from "@/lib/passport";
import { samplePassport } from "@/lib/passport-sample";
import { applyPassportUpdate, editableFields } from "@/lib/passport-update";

const power = {
  field: "availablePower",
  value: "75,5",
  status: "documented",
  documentType: "inspection",
  source: "Vistoria de 10/12",
};

function updated(passport: Passport, body: unknown) {
  return applyPassportUpdate(passport, body)?.passport;
}

describe("applyPassportUpdate", () => {
  it("grava número com vírgula, status, tipo de documento e fonte", () => {
    expect(updated(samplePassport, power)?.technical_energy.availablePower).toEqual({
      value: 75.5,
      status: "documented",
      source: "Vistoria de 10/12",
      documentType: "inspection",
    });
  });

  it("devolve a alteração com o valor e o status anteriores", () => {
    const result = applyPassportUpdate(samplePassport, power);
    expect(result?.change).toEqual({
      dimension: "technical_energy",
      field: "availablePower",
      previous: { value: null, status: "unknown", source: null },
      next: result?.passport.technical_energy.availablePower,
    });
  });

  it("exige o tipo de documento para o status documentado", () => {
    expect(applyPassportUpdate(samplePassport, { ...power, documentType: "" })).toBeNull();
    expect(applyPassportUpdate(samplePassport, { ...power, documentType: "boato" })).toBeNull();
  });

  it("não guarda tipo de documento em dado declarado", () => {
    const point = updated(samplePassport, { ...power, status: "declared" })?.technical_energy
      .availablePower;
    expect(point).toEqual({ value: 75.5, status: "declared", source: "Vistoria de 10/12" });
  });

  it("muda o próximo passo quando o dado que faltava chega", () => {
    const invoice = { field: "invoice", value: "Recebida", status: "documented", documentType: "invoice", source: "E-mail" };
    const withInvoice = updated(samplePassport, invoice)!;
    const complete = updated(withInvoice, power)!;

    expect(recommendNextStep(withInvoice).step).toBe("inspect");
    expect(recommendNextStep(complete).step).toBe("advance");
  });

  it("converte sim e não em booleano, inclusive nos campos novos", () => {
    for (const field of ["ownerInterest", "lighting", "theftHistory", "accessControl", "insideServiceRegion", "ownerAuthorization"]) {
      const result = applyPassportUpdate(samplePassport, { ...power, status: "declared", field, value: "no" });
      expect(result?.change.next.value).toBe(false);
    }
  });

  it("aceita a demanda contratada como número", () => {
    const result = applyPassportUpdate(samplePassport, { ...power, field: "contractedDemand", value: "75" });
    expect(result?.passport.technical_energy.contractedDemand.value).toBe(75);
  });

  it("permite editar campo novo em Passaporte antigo", () => {
    const legacy = { ...samplePassport, operational_risk: {} };
    const result = applyPassportUpdate(legacy, { ...power, status: "declared", field: "lighting", value: "yes" });
    expect(result?.change.previous).toEqual({ value: null, status: "unknown", source: null });
    expect(result?.passport.operational_risk.lighting.value).toBe(true);
  });

  it("limpa valor e fonte quando o status é desconhecido", () => {
    const result = updated(samplePassport, { ...power, field: "spots", status: "unknown" });
    expect(result?.technology_use.spots).toEqual({ value: null, status: "unknown", source: null });
  });

  it.each([
    { ...power, field: "inexistente" },
    { ...power, field: "networkCapacity" },
    { ...power, field: "fitPower" },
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

describe("editableFields", () => {
  it("lista os campos do esquema, sem aderência ao operador nem capacidade da rede", () => {
    const fields = editableFields().map((item) => item.field);
    expect(fields).toContain("lighting");
    expect(fields).toContain("invoice");
    expect(fields).not.toContain("networkCapacity");
    expect(fields).not.toContain("fitPower");
  });
});
