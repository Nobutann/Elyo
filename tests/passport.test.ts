import { describe, expect, it } from "vitest";
import {
  NETWORK_CAPACITY_SOURCE,
  normalizePassport,
  passportFields,
  recommendNextStep,
  type DataPoint,
  type Passport,
} from "@/lib/passport";

const documented = (value: DataPoint["value"]): DataPoint => ({
  value,
  status: "documented",
  source: "teste",
});

const declared = (value: DataPoint["value"]): DataPoint => ({
  value,
  status: "declared",
  source: "formulário",
});

const estimated = (value: DataPoint["value"]): DataPoint => ({
  value,
  status: "estimated",
  source: "estimativa",
});

const unknown = (): DataPoint => ({
  value: null,
  status: "unknown",
  source: null,
});

function basePassport(): Passport {
  return {
    territorial: {
      insideServiceRegion: declared(true),
    },
    technical_energy: {
      invoice: documented("fatura.pdf"),
      tariffGroup: documented("B3"),
      availablePower: documented(22),
    },
    technology_use: {},
    operational_risk: {
      siteSecurity: documented(true),
    },
    commercial_readiness: {
      ownerInterest: documented(true),
      lgpdConsent: documented(true),
    },
    operator_fit: {},
  };
}

describe("recommendNextStep", () => {
  it("avança quando os dados críticos são conhecidos", () => {
    expect(recommendNextStep(basePassport())).toEqual({
      step: "advance",
      reasons: ["critical_data_known"],
    });
  });

  it("aceita interesse declarado sem bloquear", () => {
    const p = basePassport();
    p.commercial_readiness.ownerInterest = declared(true);
    expect(recommendNextStep(p).step).toBe("advance");
  });

  describe("discard", () => {
    it("descarta quando o dono não tem interesse", () => {
      const p = basePassport();
      p.commercial_readiness.ownerInterest = declared(false);
      expect(recommendNextStep(p)).toEqual({
        step: "discard",
        reasons: ["owner_not_interested"],
      });
    });

    it("descarta quando a potência disponível é 0", () => {
      const p = basePassport();
      p.technical_energy.availablePower = documented(0);
      expect(recommendNextStep(p)).toEqual({
        step: "discard",
        reasons: ["no_available_power"],
      });
    });

    it("descarta quando o local está fora da RMR", () => {
      const p = basePassport();
      p.territorial.insideServiceRegion = declared(false);
      expect(recommendNextStep(p)).toEqual({
        step: "discard",
        reasons: ["outside_service_region"],
      });
    });

    it("descarta critério do operador não atendido com dado documentado ou declarado", () => {
      for (const point of [documented(false), declared(false)]) {
        const p = basePassport();
        p.operator_fit.fitPower = point;
        expect(recommendNextStep(p)).toEqual({
          step: "discard",
          reasons: ["operator_criterion_not_met"],
        });
      }
    });

    it("lista todos os motivos de descarte", () => {
      const p = basePassport();
      p.commercial_readiness.ownerInterest = declared(false);
      p.territorial.insideServiceRegion = declared(false);
      expect(recommendNextStep(p).reasons.sort()).toEqual([
        "outside_service_region",
        "owner_not_interested",
      ]);
    });

    it("tem prioridade sobre pedir dado", () => {
      const p = basePassport();
      p.technical_energy.invoice = unknown();
      p.commercial_readiness.ownerInterest = documented(false);
      expect(recommendNextStep(p)).toEqual({
        step: "discard",
        reasons: ["owner_not_interested"],
      });
    });
  });

  describe("request_data", () => {
    it("pede dado quando a fatura é desconhecida", () => {
      const p = basePassport();
      p.technical_energy.invoice = unknown();
      expect(recommendNextStep(p)).toEqual({
        step: "request_data",
        reasons: ["invoice_missing"],
      });
    });

    it("fatura apenas disponível para envio continua pedindo dado", () => {
      const p = basePassport();
      p.technical_energy.invoice = declared("Disponível para envio");
      expect(recommendNextStep(p)).toEqual({
        step: "request_data",
        reasons: ["invoice_missing"],
      });
    });

    it("pede dado quando o grupo tarifário é desconhecido", () => {
      const p = basePassport();
      p.technical_energy.tariffGroup = unknown();
      expect(recommendNextStep(p).reasons).toEqual(["tariff_group_unknown"]);
    });

    it("pede dado quando o interesse do dono é desconhecido", () => {
      const p = basePassport();
      p.commercial_readiness.ownerInterest = unknown();
      expect(recommendNextStep(p).reasons).toEqual(["owner_interest_unknown"]);
    });

    it("pede dado quando o consentimento é desconhecido", () => {
      const p = basePassport();
      p.commercial_readiness.lgpdConsent = unknown();
      expect(recommendNextStep(p)).toEqual({
        step: "request_data",
        reasons: ["consent_unknown"],
      });
    });

    it("pede dado quando o consentimento foi negado", () => {
      const p = basePassport();
      p.commercial_readiness.lgpdConsent = documented(false);
      expect(recommendNextStep(p)).toEqual({
        step: "request_data",
        reasons: ["consent_denied"],
      });
    });

    it("lista fatura e grupo tarifário juntos", () => {
      const p = basePassport();
      p.technical_energy.invoice = unknown();
      p.technical_energy.tariffGroup = unknown();
      expect(recommendNextStep(p).reasons).toEqual([
        "invoice_missing",
        "tariff_group_unknown",
      ]);
    });

    it("tem prioridade sobre vistoriar", () => {
      const p = basePassport();
      p.technical_energy.invoice = unknown();
      p.technical_energy.availablePower = unknown();
      expect(recommendNextStep(p)).toEqual({
        step: "request_data",
        reasons: ["invoice_missing"],
      });
    });
  });

  describe("inspect", () => {
    it("vistoria quando a potência disponível é desconhecida", () => {
      const p = basePassport();
      p.technical_energy.availablePower = unknown();
      expect(recommendNextStep(p)).toEqual({
        step: "inspect",
        reasons: ["power_unknown"],
      });
    });

    it("vistoria quando a potência disponível é só estimada", () => {
      const p = basePassport();
      p.technical_energy.availablePower = estimated(22);
      expect(recommendNextStep(p)).toEqual({
        step: "inspect",
        reasons: ["power_estimated"],
      });
    });

    it("potência 0 estimada ainda descarta", () => {
      const p = basePassport();
      p.technical_energy.availablePower = estimated(0);
      expect(recommendNextStep(p).step).toBe("discard");
    });

    it("vistoria quando a segurança do local é desconhecida", () => {
      const p = basePassport();
      p.operational_risk.siteSecurity = unknown();
      expect(recommendNextStep(p).reasons).toEqual(["security_unknown"]);
    });

    it("critério do operador não atendido com dado estimado leva a vistoriar", () => {
      const p = basePassport();
      p.operator_fit.fitPower = estimated(false);
      expect(recommendNextStep(p)).toEqual({
        step: "inspect",
        reasons: ["operator_criterion_estimated"],
      });
    });
  });

  it("critério do operador desconhecido ou atendido não muda o passo", () => {
    for (const point of [unknown(), documented(true)]) {
      const p = basePassport();
      p.operator_fit.fitPower = point;
      expect(recommendNextStep(p).step).toBe("advance");
    }
  });

  it("valor descritivo do operador não conta como critério", () => {
    const p = basePassport();
    p.operator_fit.chargerType = declared("AC");
    expect(recommendNextStep(p).step).toBe("advance");
  });

  it("dado informativo desconhecido não bloqueia", () => {
    const p = basePassport();
    p.technology_use.floorType = unknown();
    expect(recommendNextStep(p).step).toBe("advance");
  });

  it("região desconhecida não descarta", () => {
    const p = basePassport();
    delete p.territorial.insideServiceRegion;
    expect(recommendNextStep(p).step).toBe("advance");
  });

  it("tolera Passaporte antigo sem campos nem dimensões", () => {
    const legacy = { technical_energy: {} } as unknown as Passport;
    expect(recommendNextStep(legacy)).toEqual({
      step: "request_data",
      reasons: [
        "invoice_missing",
        "tariff_group_unknown",
        "owner_interest_unknown",
        "consent_unknown",
      ],
    });
  });
});

describe("passportFields", () => {
  it("define os campos novos de cada dimensão", () => {
    expect(passportFields.territorial).toEqual(
      expect.arrayContaining(["address", "nearbyChargers", "insideServiceRegion"]),
    );
    expect(passportFields.technical_energy).toEqual(
      expect.arrayContaining(["utility", "contractedDemand", "networkCapacity"]),
    );
    expect(passportFields.technology_use).toEqual(
      expect.arrayContaining(["compatibleCharging", "floorType", "spotCover"]),
    );
    expect(passportFields.operational_risk).toEqual(
      expect.arrayContaining(["lighting", "theftHistory", "accessControl", "photos"]),
    );
    expect(passportFields.commercial_readiness).toEqual(
      expect.arrayContaining(["decisionMaker", "ownerAuthorization", "revenueModel"]),
    );
    expect(passportFields.operator_fit).toEqual(
      expect.arrayContaining(["fitSiteType", "fitMinSpots", "fitChargerDwell"]),
    );
  });
});

describe("normalizePassport", () => {
  it("preenche campo e dimensão ausentes como desconhecido", () => {
    const legacy = {
      territorial: { city: declared("Recife/PE") },
    } as unknown as Passport;
    const result = normalizePassport(legacy);

    expect(result.territorial.city).toEqual(declared("Recife/PE"));
    expect(result.territorial.address).toEqual(unknown());
    expect(result.commercial_readiness.decisionMaker).toEqual(unknown());
    expect(Object.keys(result)).toEqual(Object.keys(passportFields));
  });

  it("mantém campos que não estão no esquema", () => {
    const p = basePassport();
    p.technology_use.legacyField = declared("x");
    expect(normalizePassport(p).technology_use.legacyField).toEqual(declared("x"));
  });

  it("fixa a capacidade real da rede como desconhecida com fonte própria", () => {
    const p = basePassport();
    p.technical_energy.networkCapacity = documented(100);
    expect(normalizePassport(p).technical_energy.networkCapacity).toEqual({
      value: null,
      status: "unknown",
      source: NETWORK_CAPACITY_SOURCE,
    });
    expect(NETWORK_CAPACITY_SOURCE).toBe("Só vistoria ou engenheiro habilitado");
  });

  it("não altera o Passaporte recebido", () => {
    const p = basePassport();
    normalizePassport(p);
    expect(p.territorial.address).toBeUndefined();
  });
});
