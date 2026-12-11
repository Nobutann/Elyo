import { describe, expect, it } from "vitest";
import {
  emptyEstablishmentForm,
  validateEstablishment,
  type EstablishmentFormValues,
} from "@/lib/establishment";
import { NETWORK_CAPACITY_SOURCE, recommendNextStep } from "@/lib/passport";
import { establishmentTypes, rmrCities } from "@/lib/site";

function filled(
  overrides: Partial<EstablishmentFormValues> = {},
): EstablishmentFormValues {
  return {
    ...emptyEstablishmentForm,
    name: "Hotel Teste",
    type: "hospitality",
    city: "Recife",
    contactName: "Pessoa Fictícia",
    contactEmail: "contato@exemplo.com",
    lgpdConsent: true,
    ...overrides,
  };
}

function valid(form: EstablishmentFormValues) {
  const result = validateEstablishment(form);
  if (!result.ok) throw new Error(JSON.stringify(result.errors));
  return result.value;
}

const passportOf = (form: EstablishmentFormValues) => valid(form).passport;

describe("listas do cadastro", () => {
  it("começa pelo segmento inicial", () => {
    expect(Object.values(establishmentTypes)).toEqual([
      "Hotel ou pousada",
      "Estacionamento",
      "Local 24h com vigilância",
      "Shopping",
      "Loja ou supermercado",
      "Hospital ou clínica",
      "Outro",
    ]);
  });

  it("tem os 15 municípios da RMR", () => {
    expect(rmrCities).toHaveLength(15);
    expect(rmrCities).toContain("Recife");
    expect(rmrCities).toContain("São Lourenço da Mata");
  });
});

describe("validateEstablishment", () => {
  it("exige nome, tipo, cidade, contato e consentimento", () => {
    const result = validateEstablishment(emptyEstablishmentForm);
    expect(result.ok).toBe(false);
    if (!result.ok) {
      expect(Object.keys(result.errors).sort()).toEqual([
        "city",
        "contactEmail",
        "contactName",
        "lgpdConsent",
        "name",
        "type",
      ]);
    }
  });

  it("aceita telefone no lugar do e-mail", () => {
    const result = validateEstablishment(
      filled({ contactEmail: "", contactPhone: "(81) 3333-0000" }),
    );
    expect(result.ok).toBe(true);
  });

  it("recusa e-mail e telefone inválidos", () => {
    for (const overrides of [
      { contactEmail: "sem-arroba" },
      { contactEmail: "", contactPhone: "123" },
    ]) {
      expect(validateEstablishment(filled(overrides)).ok).toBe(false);
    }
  });

  it("rejeita vagas inválidas, negativas ou fracionadas", () => {
    for (const spots of ["abc", "-1", "2,5"]) {
      expect(validateEstablishment(filled({ spots })).ok).toBe(false);
    }
  });

  it("rejeita potência ou demanda inválida", () => {
    expect(validateEstablishment(filled({ availablePower: "-5" })).ok).toBe(false);
    expect(
      validateEstablishment(filled({ tariffGroup: "A4", contractedDemand: "abc" })).ok,
    ).toBe(false);
  });

  it("separa o contato do Passaporte", () => {
    const value = valid(
      filled({ contactRole: "Gerente", contactPhone: "81 99999-0000" }),
    );
    expect(value.contact).toEqual({
      name: "Pessoa Fictícia",
      role: "Gerente",
      phone: "81 99999-0000",
      email: "contato@exemplo.com",
    });
    expect(JSON.stringify(value.passport)).not.toContain("Pessoa Fictícia");
    expect(JSON.stringify(value.passport)).not.toContain("contato@exemplo.com");
  });

  it("vazio no contato vira null", () => {
    expect(valid(filled()).contact.phone).toBeNull();
    expect(valid(filled()).contact.role).toBeNull();
  });
});

describe("Passaporte gerado pelo cadastro", () => {
  it("campo vazio vira desconhecido e zero é valor", () => {
    expect(passportOf(filled({ spots: " " })).technology_use.spots).toEqual({
      value: null,
      status: "unknown",
      source: null,
    });
    expect(passportOf(filled({ spots: "0" })).technology_use.spots.value).toBe(0);
  });

  it("cidade da RMR fica dentro da região, com distribuidora estimada", () => {
    const { territorial, technical_energy } = passportOf(filled({ city: "Olinda" }));
    expect(territorial.city.value).toBe("Olinda/PE");
    expect(territorial.insideServiceRegion).toEqual({
      value: true,
      status: "documented",
      source: "Conferido pela Elyo no mapa da RMR",
      documentType: "map",
    });
    expect(technical_energy.utility).toMatchObject({
      value: "Neoenergia Pernambuco",
      status: "estimated",
    });
  });

  it("outra cidade registra o local fora da região e leva a descartar", () => {
    const passport = passportOf(filled({ city: "other", otherCity: "Caruaru" }));
    expect(passport.territorial.city.value).toBe("Caruaru");
    expect(passport.territorial.insideServiceRegion).toMatchObject({ value: false, status: "documented" });
    expect(passport.technical_energy.utility.status).toBe("unknown");
    expect(recommendNextStep(passport)).toEqual({
      step: "discard",
      reasons: ["outside_service_region"],
    });
  });

  it("endereço informado é declarado", () => {
    expect(passportOf(filled({ address: "Rua Exemplo, 10" })).territorial.address).toMatchObject({
      value: "Rua Exemplo, 10",
      status: "declared",
    });
  });

  it("a fatura começa desconhecida até o arquivo chegar", () => {
    expect(passportOf(filled()).technical_energy.invoice.status).toBe("unknown");
  });

  it("grupo tarifário aceita B3, A4 e Outro como declarado; Não sei é desconhecido", () => {
    expect(passportOf(filled({ tariffGroup: "B3" })).technical_energy.tariffGroup.value).toBe("B3");
    expect(passportOf(filled({ tariffGroup: "other" })).technical_energy.tariffGroup).toMatchObject({
      value: "Outro",
      status: "declared",
    });
    expect(passportOf(filled({ tariffGroup: "" })).technical_energy.tariffGroup.status).toBe(
      "unknown",
    );
  });

  it("demanda contratada só vale para o grupo A; no B3 não se aplica", () => {
    expect(
      passportOf(filled({ tariffGroup: "A4", contractedDemand: "75" })).technical_energy
        .contractedDemand,
    ).toMatchObject({ value: 75, status: "declared" });
    expect(
      passportOf(filled({ tariffGroup: "B3", contractedDemand: "75" })).technical_energy
        .contractedDemand,
    ).toMatchObject({ value: "Não se aplica (grupo B)", status: "declared" });
    expect(
      passportOf(filled({ tariffGroup: "" })).technical_energy.contractedDemand.status,
    ).toBe("unknown");
  });

  it("potência informada pelo estabelecimento vira estimada", () => {
    const { technical_energy } = passportOf(filled({ availablePower: "22,5" }));
    expect(technical_energy.availablePower).toMatchObject({ value: 22.5, status: "estimated" });
  });

  it("fixa a capacidade real da rede como desconhecida", () => {
    expect(passportOf(filled()).technical_energy.networkCapacity).toEqual({
      value: null,
      status: "unknown",
      source: NETWORK_CAPACITY_SOURCE,
    });
  });

  it("estima a recarga compatível pela permanência", () => {
    expect(passportOf(filled({ dwellTime: "short" })).technology_use.compatibleCharging).toMatchObject({
      value: "DC (permanência curta)",
      status: "estimated",
    });
    expect(passportOf(filled({ dwellTime: "long" })).technology_use.compatibleCharging.value).toBe(
      "AC (permanência longa)",
    );
    expect(passportOf(filled({ dwellTime: "" })).technology_use.compatibleCharging.status).toBe(
      "unknown",
    );
  });

  it("grava as três respostas de segurança", () => {
    const { operational_risk } = passportOf(
      filled({ siteSecurity: "yes", lighting: "no", theftHistory: "no" }),
    );
    expect(operational_risk.siteSecurity.value).toBe(true);
    expect(operational_risk.lighting.value).toBe(false);
    expect(operational_risk.theftHistory.value).toBe(false);
  });

  it("grava quem decide e o formato de receita", () => {
    const { commercial_readiness } = passportOf(
      filled({ decisionAuthority: "owner", revenueModel: "share" }),
    );
    expect(commercial_readiness.decisionMaker).toMatchObject({
      value: "O proprietário",
      status: "declared",
    });
    expect(commercial_readiness.revenueModel.value).toBe("Percentual da recarga");
  });

  it("registra o consentimento como documentado", () => {
    expect(passportOf(filled()).commercial_readiness.lgpdConsent).toMatchObject({
      value: true,
      status: "documented",
    });
  });

  it("sem fatura o cadastro leva a pedir dado", () => {
    const passport = passportOf(
      filled({ ownerInterest: "yes", tariffGroup: "B3", siteSecurity: "yes" }),
    );
    expect(recommendNextStep(passport)).toEqual({
      step: "request_data",
      reasons: ["invoice_missing"],
    });
  });

  it("responsável sem interesse leva a descartar", () => {
    expect(recommendNextStep(passportOf(filled({ ownerInterest: "no" }))).step).toBe("discard");
  });
});
