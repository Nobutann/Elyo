import { describe, expect, it } from "vitest";
import {
  recommendNextStep,
  type DataPoint,
  type Passport,
} from "@/lib/passport";

const documented = (value: DataPoint["value"]): DataPoint => ({
  value,
  status: "documented",
  source: "teste",
});

const unknown = (): DataPoint => ({
  value: null,
  status: "unknown",
  source: null,
});

function basePassport(): Passport {
  return {
    territorial: {},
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
  it("recomenda advance quando todos os críticos estão conhecidos", () => {
    expect(recommendNextStep(basePassport())).toBe("advance");
  });

  it("aceita crítico declarado ou estimado (exceto potência) sem bloquear", () => {
    const p = basePassport();
    p.commercial_readiness.ownerInterest = {
      value: true,
      status: "declared",
      source: "formulário",
    };
    expect(recommendNextStep(p)).toBe("advance");
  });

  it("descarta quando o dono não tem interesse", () => {
    const p = basePassport();
    p.commercial_readiness.ownerInterest = documented(false);
    expect(recommendNextStep(p)).toBe("discard");
  });

  it("descarta quando não há potência possível (0 kW)", () => {
    const p = basePassport();
    p.technical_energy.availablePower = documented(0);
    expect(recommendNextStep(p)).toBe("discard");
  });

  it("discard tem prioridade sobre request_data", () => {
    const p = basePassport();
    p.technical_energy.invoice = unknown();
    p.commercial_readiness.ownerInterest = documented(false);
    expect(recommendNextStep(p)).toBe("discard");
  });

  it("pede dado quando a fatura é desconhecida", () => {
    const p = basePassport();
    p.technical_energy.invoice = unknown();
    expect(recommendNextStep(p)).toBe("request_data");
  });

  it("pede dado quando o grupo tarifário é desconhecido", () => {
    const p = basePassport();
    p.technical_energy.tariffGroup = unknown();
    expect(recommendNextStep(p)).toBe("request_data");
  });

  it("pede dado quando o consentimento LGPD é desconhecido", () => {
    const p = basePassport();
    p.commercial_readiness.lgpdConsent = unknown();
    expect(recommendNextStep(p)).toBe("request_data");
  });

  it("pede dado quando o interesse do dono é desconhecido", () => {
    const p = basePassport();
    p.commercial_readiness.ownerInterest = unknown();
    expect(recommendNextStep(p)).toBe("request_data");
  });

  it("pede vistoria quando a potência disponível é desconhecida", () => {
    const p = basePassport();
    p.technical_energy.availablePower = unknown();
    expect(recommendNextStep(p)).toBe("inspect");
  });

  it("pede vistoria quando a potência disponível é só estimada", () => {
    const p = basePassport();
    p.technical_energy.availablePower = {
      value: 22,
      status: "estimated",
      source: "crawler",
    };
    expect(recommendNextStep(p)).toBe("inspect");
  });

  it("pede vistoria quando a segurança do local é desconhecida", () => {
    const p = basePassport();
    p.operational_risk.siteSecurity = unknown();
    expect(recommendNextStep(p)).toBe("inspect");
  });

  it("request_data tem prioridade sobre inspect", () => {
    const p = basePassport();
    p.technical_energy.invoice = unknown();
    p.technical_energy.availablePower = unknown();
    expect(recommendNextStep(p)).toBe("request_data");
  });

  it("dado informativo desconhecido não bloqueia", () => {
    const p = basePassport();
    p.territorial.floorType = unknown();
    expect(recommendNextStep(p)).toBe("advance");
  });

  it("pede dado quando o consentimento LGPD foi negado", () => {
  const p = basePassport();
  p.commercial_readiness.lgpdConsent = documented(false);
  expect(recommendNextStep(p)).toBe("request_data");
  });

  it("descarta quando um critério do operador não é atendido", () => {
  const p = basePassport();
  p.operator_fit.fitPower = documented(false);
  expect(recommendNextStep(p)).toBe("discard");
  });

  it("critério do operador desconhecido não descarta", () => {
  const p = basePassport();
  p.operator_fit.fitPower = unknown();
  expect(recommendNextStep(p)).toBe("advance");
  });

  it("critério do operador atendido não altera o próximo passo", () => {
  const p = basePassport();
  p.operator_fit.fitPower = documented(true);
  expect(recommendNextStep(p)).toBe("advance");
  });
});