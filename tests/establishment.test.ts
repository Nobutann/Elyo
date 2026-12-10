import { describe, expect, it } from "vitest";
import {
  emptyEstablishmentForm,
  validateEstablishment,
  type EstablishmentFormValues,
} from "@/lib/establishment";
import { recommendNextStep } from "@/lib/passport";

function filled(
  overrides: Partial<EstablishmentFormValues> = {},
): EstablishmentFormValues {
  return {
    ...emptyEstablishmentForm,
    name: "Hotel Teste",
    type: "hospitality",
    lgpdConsent: true,
    ...overrides,
  };
}

function passportOf(form: EstablishmentFormValues) {
  const result = validateEstablishment(form);
  if (!result.ok) throw new Error("formulário inválido");
  return result.value.passport;
}

describe("validateEstablishment", () => {
  it("exige nome, tipo e consentimento", () => {
    const result = validateEstablishment(emptyEstablishmentForm);
    expect(result.ok).toBe(false);
    if (!result.ok) {
      expect(Object.keys(result.errors).sort()).toEqual([
        "lgpdConsent",
        "name",
        "type",
      ]);
    }
  });

  it("rejeita vagas inválidas, negativas ou fracionadas", () => {
    for (const spots of ["abc", "-1", "2,5"]) {
      const result = validateEstablishment(filled({ spots }));
      expect(result.ok).toBe(false);
    }
  });

  it("rejeita potência inválida ou negativa", () => {
    for (const availablePower of ["abc", "-5"]) {
      const result = validateEstablishment(filled({ availablePower }));
      expect(result.ok).toBe(false);
    }
  });

  it("campo vazio vira desconhecido", () => {
    const { technology_use } = passportOf(filled({ spots: "  " }));
    expect(technology_use.spots).toEqual({
      value: null,
      status: "unknown",
      source: null,
    });
  });

  it("zero é um valor, não ausência", () => {
    const { technology_use } = passportOf(filled({ spots: "0" }));
    expect(technology_use.spots.value).toBe(0);
    expect(technology_use.spots.status).toBe("declared");
  });

  it("potência informada pelo estabelecimento vira estimada", () => {
    const { technical_energy } = passportOf(filled({ availablePower: "22,5" }));
    expect(technical_energy.availablePower.value).toBe(22.5);
    expect(technical_energy.availablePower.status).toBe("estimated");
  });

  it("registra o consentimento como documentado", () => {
    const { commercial_readiness } = passportOf(filled());
    expect(commercial_readiness.lgpdConsent.value).toBe(true);
    expect(commercial_readiness.lgpdConsent.status).toBe("documented");
  });

  it("dono sem interesse leva a descartar", () => {
    const passport = passportOf(filled({ ownerInterest: "no" }));
    expect(recommendNextStep(passport).step).toBe("discard");
  });

  it("potência zero leva a descartar", () => {
    const passport = passportOf(filled({ availablePower: "0" }));
    expect(recommendNextStep(passport).step).toBe("discard");
  });

  it("sem fatura informada leva a pedir dado", () => {
    const passport = passportOf(
      filled({ ownerInterest: "yes", tariffGroup: "B3", siteSecurity: "yes" }),
    );
    expect(recommendNextStep(passport).step).toBe("request_data");
  });

  it("fatura só disponível para envio continua pedindo dado", () => {
    const passport = passportOf(
      filled({
        ownerInterest: "yes",
        hasInvoice: "yes",
        tariffGroup: "B3",
        availablePower: "22",
        siteSecurity: "yes",
      }),
    );
    expect(recommendNextStep(passport)).toEqual({
      step: "request_data",
      reasons: ["invoice_missing"],
    });
  });
});