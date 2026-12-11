import { describe, expect, it } from "vitest";
import {
  normalizePassport,
  recommendNextStep,
  type DataPoint,
  type Passport,
} from "@/lib/passport";
import {
  formatReasons,
  formatStatusCounts,
  resolverLabels,
} from "@/lib/passport-labels";
import { samplePassport, sampleEstablishment } from "@/lib/passport-sample";
import { countStatuses, listGaps } from "@/lib/passport-summary";

const point = (status: DataPoint["status"], value: DataPoint["value"] = "x"): DataPoint => ({
  value: status === "unknown" ? null : value,
  status,
  source: status === "unknown" ? null : "teste",
});

function emptyPassport(): Passport {
  return {
    territorial: {},
    technical_energy: {},
    technology_use: {},
    operational_risk: {},
    commercial_readiness: {},
    operator_fit: {},
  };
}

describe("countStatuses", () => {
  it("conta os campos por status", () => {
    expect(
      countStatuses({
        a: point("documented"),
        b: point("documented"),
        c: point("declared"),
        d: point("unknown"),
      }),
    ).toEqual({ documented: 2, declared: 1, estimated: 0, unknown: 1 });
  });
});

describe("formatStatusCounts", () => {
  it("usa singular e plural e omite zeros", () => {
    expect(
      formatStatusCounts({ documented: 2, declared: 1, estimated: 0, unknown: 1 }),
    ).toBe("2 documentados · 1 declarado · 1 desconhecido");
  });

  it("indica quando não há dado", () => {
    expect(
      formatStatusCounts({ documented: 0, declared: 0, estimated: 0, unknown: 0 }),
    ).toBe("Nenhum dado registrado");
  });
});

describe("formatReasons", () => {
  it("junta os motivos com vírgula e 'e'", () => {
    expect(formatReasons(["invoice_missing"])).toBe("falta o arquivo da fatura");
    expect(formatReasons(["invoice_missing", "tariff_group_unknown"])).toBe(
      "falta o arquivo da fatura e falta o grupo tarifário",
    );
    expect(
      formatReasons(["invoice_missing", "tariff_group_unknown", "consent_unknown"]),
    ).toBe(
      "falta o arquivo da fatura, falta o grupo tarifário e falta o consentimento LGPD",
    );
  });
});

describe("listGaps", () => {
  it("lista só dados desconhecidos ou estimados, com quem resolve", () => {
    const p = emptyPassport();
    p.technical_energy.invoice = point("unknown");
    p.technical_energy.availablePower = point("estimated", 22);
    p.technical_energy.utility = point("estimated");
    p.technology_use.spots = point("declared", 4);
    p.operational_risk.photos = point("documented");

    expect(listGaps(p)).toEqual([
      { dimension: "technical_energy", field: "invoice", status: "unknown", resolver: "establishment" },
      { dimension: "technical_energy", field: "availablePower", status: "estimated", resolver: "inspection" },
      { dimension: "technical_energy", field: "utility", status: "estimated", resolver: "elyo" },
    ]);
  });

  it("a capacidade real da rede só se resolve na vistoria", () => {
    const gaps = listGaps(normalizePassport(emptyPassport()));
    expect(gaps.find((gap) => gap.field === "networkCapacity")?.resolver).toBe(
      "inspection",
    );
  });

  it("ignora a aderência ao operador", () => {
    const p = emptyPassport();
    p.operator_fit.fitPower = point("unknown");
    expect(listGaps(p)).toEqual([]);
  });

  it("não pede demanda contratada a quem é do grupo B3", () => {
    const p = emptyPassport();
    p.technical_energy.contractedDemand = point("unknown");
    expect(listGaps(p)).toHaveLength(1);
    p.technical_energy.tariffGroup = point("declared", "B3");
    expect(listGaps(p).map((gap) => gap.field)).toEqual([]);
  });

  it("campo fora da tabela é resolvido pelo estabelecimento", () => {
    const p = emptyPassport();
    p.territorial.legacyField = point("unknown");
    expect(listGaps(p)[0].resolver).toBe("establishment");
  });

  it("tem rótulo para quem resolve", () => {
    expect(resolverLabels).toEqual({
      establishment: "Estabelecimento",
      elyo: "Elyo",
      inspection: "Vistoria",
    });
  });
});

describe("Passaporte de exemplo", () => {
  it("preenche todos os campos das 6 dimensões", () => {
    const normalized = normalizePassport(samplePassport);
    for (const dimension of Object.keys(normalized) as (keyof Passport)[]) {
      expect(Object.keys(samplePassport[dimension]).sort()).toEqual(
        Object.keys(normalized[dimension]).sort(),
      );
    }
  });

  it("mistura os 4 status", () => {
    const statuses = new Set(
      Object.values(samplePassport).flatMap((dimension) =>
        Object.values(dimension).map((p) => p.status),
      ),
    );
    expect([...statuses].sort()).toEqual([
      "declared",
      "documented",
      "estimated",
      "unknown",
    ]);
  });

  it("continua resultando em pedir dado pela fatura", () => {
    const { step, reasons } = recommendNextStep(samplePassport);
    expect(step).toBe("request_data");
    expect(reasons).toContain("invoice_missing");
  });

  it("é um hotel em Boa Viagem", () => {
    expect(sampleEstablishment.name).toMatch(/Hotel/);
    expect(samplePassport.territorial.neighborhood.value).toBe("Boa Viagem");
  });
});

describe("Passaporte de exemplo coerente", () => {
  it("decisor proprietário com autorização declarada", () => {
    expect(samplePassport.commercial_readiness.ownerAuthorization).toMatchObject({
      value: true,
      status: "declared",
    });
  });

  it("B3 sem demanda contratada e região documentada pela Elyo", () => {
    expect(samplePassport.technical_energy.contractedDemand.value).toBe("Não se aplica (grupo B)");
    expect(samplePassport.territorial.insideServiceRegion.status).toBe("documented");
    expect(samplePassport.territorial.nearbyChargers.source).toMatch(/^Mapa público de eletropostos/);
  });
});
