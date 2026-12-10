import { describe, expect, it } from "vitest";
import { normalizePassport, type DataPoint, type Passport } from "@/lib/passport";
import { samplePassport } from "@/lib/passport-sample";
import { countStatuses } from "@/lib/passport-summary";
import { previewLetter, toPreview } from "@/lib/preview";

const NAME = "Pousada Segredo Azul";
const secret = (value: DataPoint["value"], status: DataPoint["status"] = "declared"): DataPoint => ({
  value,
  status,
  source: `E-mail de Maria Fictícia, ${NAME}`,
});

function identifiablePassport(): Passport {
  return {
    territorial: {
      city: secret("Recife/PE"),
      neighborhood: secret("Boa Viagem"),
      establishmentType: secret("Hotel ou pousada"),
      address: secret("Rua Sigilosa, 77", "documented"),
    },
    technical_energy: {
      invoice: secret("fatura-pousada-segredo-azul.pdf", "documented"),
      tariffGroup: secret("B3"),
      availablePower: secret(30, "estimated"),
    },
    technology_use: { spots: secret(6) },
    operational_risk: {
      siteSecurity: secret(true),
      photos: secret("fotos-segredo-azul.zip", "documented"),
    },
    commercial_readiness: {
      ownerInterest: secret(true),
      lgpdConsent: secret(true, "documented"),
      decisionMaker: secret("Maria Fictícia, (81) 99999-0000, maria@exemplo.com"),
    },
    operator_fit: { legacyContact: secret("maria@exemplo.com") },
  };
}

describe("toPreview", () => {
  it("monta o título com tipo e bairro", () => {
    expect(toPreview(identifiablePassport()).title).toBe("Hotel ou pousada · Boa Viagem");
  });

  it("usa a cidade quando o bairro é desconhecido", () => {
    const p = identifiablePassport();
    p.territorial.neighborhood = { value: null, status: "unknown", source: null };
    expect(toPreview(p).title).toBe("Hotel ou pousada · Recife");
  });

  it("não deixa vazar nome, endereço, contato nem fonte identificável", () => {
    const text = JSON.stringify(toPreview(identifiablePassport()));
    for (const leak of ["Segredo", "segredo", "Sigilosa", "Maria", "99999", "@", "E-mail"]) {
      expect(text).not.toContain(leak);
    }
  });

  it("mantém o status dos campos ocultos", () => {
    const { passport } = toPreview(identifiablePassport());
    expect(passport.territorial.address).toEqual({
      value: "Liberado ao avançar",
      status: "documented",
      source: "Documento conferido pela Elyo",
    });
    expect(passport.commercial_readiness.decisionMaker.status).toBe("declared");
  });

  it("mantém valores que não identificam, com fonte genérica", () => {
    const { passport } = toPreview(identifiablePassport());
    expect(passport.technical_energy.availablePower).toEqual({
      value: 30,
      status: "estimated",
      source: "Estimativa da Elyo",
    });
    expect(passport.technology_use.spots.value).toBe(6);
  });

  it("descarta campos fora do esquema", () => {
    const { passport } = toPreview(identifiablePassport());
    expect(passport.operator_fit.legacyContact).toBeUndefined();
  });

  it("preserva a contagem de status de cada dimensão", () => {
    const normalized = normalizePassport(samplePassport);
    const { passport } = toPreview(samplePassport);
    for (const dimension of Object.keys(normalized) as (keyof Passport)[]) {
      expect(countStatuses(passport[dimension])).toEqual(
        countStatuses(normalized[dimension]),
      );
    }
  });
});

describe("previewLetter", () => {
  it("nomeia os locais por letra", () => {
    expect(previewLetter(0)).toBe("A");
    expect(previewLetter(25)).toBe("Z");
    expect(previewLetter(26)).toBe("AA");
    expect(previewLetter(27)).toBe("AB");
  });
});
