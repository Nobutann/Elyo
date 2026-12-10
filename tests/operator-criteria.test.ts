import { describe, expect, it } from "vitest";
import {
  applyOperatorCriteria,
  emptyOperatorCriteriaForm,
  readOperatorCriteriaForm,
  validateOperatorCriteria,
  type OperatorCriteria,
} from "@/lib/operator-criteria";
import {
  recommendNextStep,
  type DataPoint,
  type DataStatus,
  type Passport,
} from "@/lib/passport";

const point = (
  value: DataPoint["value"],
  status: DataStatus = "declared",
): DataPoint => ({ value, status, source: "teste" });

const unknown = (): DataPoint => ({ value: null, status: "unknown", source: null });

function localPassport(overrides: Partial<Passport> = {}): Passport {
  return {
    territorial: {},
    technical_energy: {},
    technology_use: {},
    operational_risk: {},
    commercial_readiness: {},
    operator_fit: {},
    ...overrides,
  };
}

function criteria(overrides: Partial<OperatorCriteria> = {}): OperatorCriteria {
  return {
    name: "CPO Teste",
    minPower: null,
    chargerType: null,
    requires24h: false,
    requiresSecurity: false,
    regions: [],
    siteTypes: [],
    minSpots: null,
    ...overrides,
  };
}

function readyPassport(): Passport {
  return localPassport({
    technical_energy: {
      invoice: point("fatura.pdf", "documented"),
      tariffGroup: point("B3", "documented"),
      availablePower: point(22, "documented"),
    },
    operational_risk: { siteSecurity: point(true) },
    commercial_readiness: {
      ownerInterest: point(true),
      lgpdConsent: point(true, "documented"),
    },
  });
}

describe("validateOperatorCriteria", () => {
  it("exige o nome do operador", () => {
    const result = validateOperatorCriteria(emptyOperatorCriteriaForm);
    expect(result.ok).toBe(false);
    if (!result.ok) expect(Object.keys(result.errors)).toEqual(["name"]);
  });

  it("rejeita potência mínima inválida ou negativa", () => {
    for (const minPower of ["abc", "-5"]) {
      const result = validateOperatorCriteria({
        ...emptyOperatorCriteriaForm,
        name: "CPO",
        minPower,
      });
      expect(result.ok).toBe(false);
    }
  });

  it("potência vazia vira null e zero continua sendo zero", () => {
    const base = { ...emptyOperatorCriteriaForm, name: "CPO" };
    const empty = validateOperatorCriteria({ ...base, minPower: " " });
    const zero = validateOperatorCriteria({ ...base, minPower: "0" });
    expect(empty.ok && empty.value.minPower).toBeNull();
    expect(zero.ok && zero.value.minPower).toBe(0);
  });

  it("aceita só municípios da RMR e tipos de local conhecidos", () => {
    const base = { ...emptyOperatorCriteriaForm, name: "CPO" };
    const ok = validateOperatorCriteria({ ...base, regions: ["Recife", "Olinda"], siteTypes: ["hospitality"] });
    expect(ok.ok && ok.value.regions).toEqual(["Recife", "Olinda"]);
    expect(ok.ok && ok.value.siteTypes).toEqual(["hospitality"]);
    expect(validateOperatorCriteria({ ...base, regions: ["Caruaru"] }).ok).toBe(false);
    expect(validateOperatorCriteria({ ...base, siteTypes: ["castelo"] }).ok).toBe(false);
  });

  it("vagas mínimas: inteiro não negativo, vazio é null e zero é zero", () => {
    const base = { ...emptyOperatorCriteriaForm, name: "CPO" };
    for (const minSpots of ["abc", "-1", "1,5"]) {
      expect(validateOperatorCriteria({ ...base, minSpots }).ok).toBe(false);
    }
    const empty = validateOperatorCriteria({ ...base, minSpots: "" });
    const zero = validateOperatorCriteria({ ...base, minSpots: "0" });
    expect(empty.ok && empty.value.minSpots).toBeNull();
    expect(zero.ok && zero.value.minSpots).toBe(0);
  });
});

describe("readOperatorCriteriaForm", () => {
  it("aceita o formulário completo e descarta campos extras", () => {
    const body = { ...emptyOperatorCriteriaForm, name: "CPO", regions: ["Recife"], extra: 1 };
    expect(readOperatorCriteriaForm(body)).toEqual({ ...emptyOperatorCriteriaForm, name: "CPO", regions: ["Recife"] });
  });

  it.each([
    null,
    [],
    { ...emptyOperatorCriteriaForm, regions: "Recife" },
    { ...emptyOperatorCriteriaForm, siteTypes: [1] },
    { ...emptyOperatorCriteriaForm, requires24h: "sim" },
    { ...emptyOperatorCriteriaForm, name: undefined },
  ])("recusa corpo inválido: %j", (body) => {
    expect(readOperatorCriteriaForm(body)).toBeNull();
  });
});

describe("applyOperatorCriteria", () => {
  it("não cria item para critério não definido", () => {
    const result = applyOperatorCriteria(readyPassport(), criteria());
    expect(result.operator_fit).toEqual({});
  });

  it("não altera o Passaporte original", () => {
    const original = readyPassport();
    applyOperatorCriteria(original, criteria({ minPower: 10 }));
    expect(original.operator_fit).toEqual({});
  });

  it("potência: atende no limite exato", () => {
    const { operator_fit } = applyOperatorCriteria(
      readyPassport(),
      criteria({ minPower: 22 }),
    );
    expect(operator_fit.fitPower.value).toBe(true);
  });

  it("potência: não atende abaixo do mínimo", () => {
    const { operator_fit } = applyOperatorCriteria(
      readyPassport(),
      criteria({ minPower: 50 }),
    );
    expect(operator_fit.fitPower.value).toBe(false);
  });

  it("potência: desconhecida fica desconhecida", () => {
    const passport = localPassport({
      technical_energy: { availablePower: unknown() },
    });
    const { operator_fit } = applyOperatorCriteria(
      passport,
      criteria({ minPower: 22 }),
    );
    expect(operator_fit.fitPower).toEqual(unknown());
  });

  it("o status do critério acompanha o status do dado do local", () => {
    const passport = localPassport({
      technical_energy: { availablePower: point(30, "estimated") },
    });
    const { operator_fit } = applyOperatorCriteria(
      passport,
      criteria({ minPower: 22 }),
    );
    expect(operator_fit.fitPower.status).toBe("estimated");
  });

  it("região: ignora maiúsculas e acentos", () => {
    const passport = localPassport({
      territorial: { city: point("São Lourenço da Mata/PE") },
    });
    const { operator_fit } = applyOperatorCriteria(
      passport,
      criteria({ regions: ["Recife", "sao lourenco da mata"] }),
    );
    expect(operator_fit.fitRegion.value).toBe(true);
  });

  it("região: cidade fora da lista não atende", () => {
    const passport = localPassport({ territorial: { city: point("Recife/PE") } });
    const { operator_fit } = applyOperatorCriteria(
      passport,
      criteria({ regions: ["Olinda"] }),
    );
    expect(operator_fit.fitRegion.value).toBe(false);
  });

  it("região: local sem cidade fica desconhecido", () => {
    const passport = localPassport({ territorial: { city: point("PE") } });
    const { operator_fit } = applyOperatorCriteria(
      passport,
      criteria({ regions: ["Recife"] }),
    );
    expect(operator_fit.fitRegion).toEqual(unknown());
  });

  it("horário: reconhece 24h e 24 horas", () => {
    for (const text of ["24h", "24 horas", "Aberto 24 horas por dia"]) {
      const passport = localPassport({
        technology_use: { openingHours: point(text) },
      });
      const { operator_fit } = applyOperatorCriteria(
        passport,
        criteria({ requires24h: true }),
      );
      expect(operator_fit.fitHours.value).toBe(true);
    }
  });

  it("horário: faixa comercial não atende e vazio fica desconhecido", () => {
    const limited = localPassport({
      technology_use: { openingHours: point("6h às 22h") },
    });
    const empty = localPassport({
      technology_use: { openingHours: unknown() },
    });
    const c = criteria({ requires24h: true });
    expect(applyOperatorCriteria(limited, c).operator_fit.fitHours.value).toBe(false);
    expect(applyOperatorCriteria(empty, c).operator_fit.fitHours).toEqual(unknown());
  });

  it("vigilância: sim atende, não não atende, desconhecido fica desconhecido", () => {
    const c = criteria({ requiresSecurity: true });
    const withValue = (value: DataPoint) =>
      applyOperatorCriteria(
        localPassport({ operational_risk: { siteSecurity: value } }),
        c,
      ).operator_fit.fitSecurity;
    expect(withValue(point(true)).value).toBe(true);
    expect(withValue(point(false)).value).toBe(false);
    expect(withValue(unknown())).toEqual(unknown());
  });

  it("registra o tipo de carregador buscado sem comparar", () => {
    const { operator_fit } = applyOperatorCriteria(
      readyPassport(),
      criteria({ chargerType: "dc" }),
    );
    expect(operator_fit.chargerType.value).toBe("DC");
  });

  it("critério não atendido leva a descartar um local que avançaria", () => {
    const passport = readyPassport();
    expect(recommendNextStep(passport).step).toBe("advance");
    const evaluated = applyOperatorCriteria(passport, criteria({ minPower: 50 }));
    expect(recommendNextStep(evaluated).step).toBe("discard");
  });

  it("critério atendido mantém o próximo passo", () => {
    const evaluated = applyOperatorCriteria(
      readyPassport(),
      criteria({ minPower: 22 }),
    );
    expect(recommendNextStep(evaluated).step).toBe("advance");
  });

  it("tipo de local preferido compara com o tipo do local", () => {
    const hotel = localPassport({ territorial: { establishmentType: point("Hotel ou pousada") } });
    const shop = localPassport({ territorial: { establishmentType: point("Loja ou supermercado") } });
    const c = criteria({ siteTypes: ["hospitality", "parking"] });
    expect(applyOperatorCriteria(hotel, c).operator_fit.fitSiteType).toMatchObject({ value: true, status: "declared" });
    expect(applyOperatorCriteria(shop, c).operator_fit.fitSiteType.value).toBe(false);
    expect(applyOperatorCriteria(localPassport(), c).operator_fit.fitSiteType).toEqual(unknown());
  });

  it("vagas mínimas compara com as vagas do local", () => {
    const c = criteria({ minSpots: 4 });
    const withSpots = (spots: number) =>
      applyOperatorCriteria(localPassport({ technology_use: { spots: point(spots) } }), c).operator_fit.fitMinSpots.value;
    expect(withSpots(4)).toBe(true);
    expect(withSpots(3)).toBe(false);
    expect(applyOperatorCriteria(localPassport(), c).operator_fit.fitMinSpots).toEqual(unknown());
  });

  it("carregador comparado com a permanência é sempre estimado", () => {
    const longStay = localPassport({
      technology_use: { compatibleCharging: point("AC (permanência longa)", "estimated") },
    });
    const shortStay = localPassport({
      technology_use: { compatibleCharging: point("DC (permanência curta)", "estimated") },
    });
    const fit = (passport: Passport, chargerType: OperatorCriteria["chargerType"]) =>
      applyOperatorCriteria(passport, criteria({ chargerType })).operator_fit.fitChargerDwell;

    expect(fit(longStay, "ac")).toMatchObject({ value: true, status: "estimated" });
    expect(fit(longStay, "dc")).toMatchObject({ value: false, status: "estimated" });
    expect(fit(shortStay, "dc").value).toBe(true);
    expect(fit(shortStay, "both").value).toBe(true);
    expect(fit(localPassport(), "ac")).toEqual(unknown());
  });

  it("carregador incompatível com a permanência leva a vistoriar, não a descartar", () => {
    const passport = readyPassport();
    passport.technology_use.compatibleCharging = point("AC (permanência longa)", "estimated");
    const evaluated = applyOperatorCriteria(passport, criteria({ chargerType: "dc" }));
    expect(recommendNextStep(evaluated)).toEqual({
      step: "inspect",
      reasons: ["operator_criterion_estimated"],
    });
  });
});
