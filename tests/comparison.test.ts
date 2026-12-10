import { describe, expect, it } from "vitest";
import { buildComparisonRows, suggestSites, summarizeCriteria } from "@/lib/comparison";
import type { OperatorCriteria } from "@/lib/operator-criteria";
import type { DataPoint, DataStatus, Passport } from "@/lib/passport";

function passport(overrides: Partial<Passport> = {}): Passport {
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

const spots: DataPoint = { value: 6, status: "declared", source: "Formulário" };

describe("buildComparisonRows", () => {
  it("alinha os valores na ordem dos locais", () => {
    const other: DataPoint = { ...spots, value: 10 };
    const rows = buildComparisonRows([
      passport({ technology_use: { spots } }),
      passport({ technology_use: { spots: other } }),
    ]);

    expect(rows).toEqual([
      { dimension: "technology_use", field: "spots", points: [spots, other] },
    ]);
  });

  it("marca como null o campo que um local não tem", () => {
    const rows = buildComparisonRows([
      passport(),
      passport({ technology_use: { spots } }),
    ]);

    expect(rows[0].points).toEqual([null, spots]);
  });

  it("segue a ordem das dimensões", () => {
    const rows = buildComparisonRows([
      passport({ technology_use: { spots }, territorial: { city: spots } }),
    ]);

    expect(rows.map((row) => row.field)).toEqual(["city", "spots"]);
  });
});

const point = (value: DataPoint["value"], status: DataStatus = "declared"): DataPoint => ({
  value,
  status,
  source: "teste",
});

function site(id: string, overrides: { power?: number; city?: string; invoice?: boolean } = {}) {
  return {
    id,
    passport: passport({
      territorial: { city: point(`${overrides.city ?? "Recife"}/PE`), insideServiceRegion: point(true) },
      technical_energy: {
        invoice: overrides.invoice === false ? point(null, "unknown") : point("ok", "documented"),
        tariffGroup: point("B3"),
        availablePower: point(overrides.power ?? 30, "documented"),
      },
      operational_risk: { siteSecurity: point(true) },
      commercial_readiness: { ownerInterest: point(true), lgpdConsent: point(true, "documented") },
    }),
  };
}

const criteria = (overrides: Partial<OperatorCriteria> = {}): OperatorCriteria => ({
  name: "CPO",
  minPower: null,
  chargerType: null,
  regions: [],
  siteTypes: [],
  minSpots: null,
  requires24h: false,
  requiresSecurity: false,
  ...overrides,
});

describe("suggestSites", () => {
  it("deixa de fora quem seria descartado para o operador", () => {
    const sites = [site("a", { power: 10 }), site("b"), site("c", { city: "Olinda" }), site("d")];
    expect(suggestSites(sites, criteria({ minPower: 22, regions: ["Recife"] }))).toEqual(["b", "d"]);
  });

  it("prioriza avançar, depois vistoriar, depois pedir dado, e limita a 5", () => {
    const sites = [
      site("pede", { invoice: false }),
      site("a1"),
      site("a2"),
      site("a3"),
      site("a4"),
      site("a5"),
    ];
    expect(suggestSites(sites, criteria())).toEqual(["a1", "a2", "a3", "a4", "a5"]);
    expect(suggestSites(sites.slice(0, 3), criteria())).toEqual(["a1", "a2", "pede"]);
  });
});

describe("summarizeCriteria", () => {
  it("resume os critérios definidos", () => {
    expect(
      summarizeCriteria(
        criteria({
          minPower: 22,
          chargerType: "ac",
          regions: ["Recife", "Olinda"],
          siteTypes: ["hospitality"],
          minSpots: 0,
          requires24h: true,
          requiresSecurity: true,
        }),
      ),
    ).toEqual([
      "Potência mínima: 22 kW",
      "Carregador: AC",
      "Municípios: Recife, Olinda",
      "Tipos de local: Hotel ou pousada",
      "Vagas mínimas: 0",
      "Funcionamento 24 horas",
      "Vigilância ou controle de acesso",
    ]);
  });

  it("avisa quando não há critério", () => {
    expect(summarizeCriteria(criteria())).toEqual(["Sem critérios definidos"]);
  });
});
