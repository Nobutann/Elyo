import { describe, expect, it } from "vitest";
import { emptyEstablishmentForm, validateEstablishment } from "@/lib/establishment";
import { summarizeForEstablishment } from "@/lib/establishment-feedback";
import { markFilesReceived } from "@/lib/uploads";

function passport(overrides = {}) {
  const result = validateEstablishment({
    ...emptyEstablishmentForm,
    name: "Hotel Teste",
    type: "hospitality",
    city: "Recife",
    contactName: "Pessoa Fictícia",
    contactEmail: "contato@exemplo.com",
    lgpdConsent: true,
    ...overrides,
  });
  if (!result.ok) throw new Error("inválido");
  return result.value.passport;
}

describe("summarizeForEstablishment", () => {
  it("lista o que já sabemos em linguagem simples", () => {
    const { known } = summarizeForEstablishment(
      passport({ spots: "6", ownerInterest: "yes", tariffGroup: "B3" }),
    );
    expect(known).toContainEqual({ label: "Vagas que podem receber recarga", value: "6" });
    expect(known).toContainEqual({ label: "Interesse em receber recarga", value: "Sim" });
    expect(known).toContainEqual({ label: "Grupo tarifário", value: "B3" });
  });

  it("não mostra estimativas da Elyo nem vocabulário do operador", () => {
    const { known } = summarizeForEstablishment(passport({ dwellTime: "long" }));
    const text = JSON.stringify(known);
    expect(text).not.toContain("Recarga compatível");
    expect(text).not.toContain("Distribuidora");
    expect(text).not.toMatch(/dono|Descartar|Vistoriar|operador/i);
  });

  it("pede fatura e fotos enquanto não chegam", () => {
    const { missing } = summarizeForEstablishment(passport());
    expect(missing.map((item) => item.upload)).toEqual(["invoice", "photo"]);
  });

  it("tira do que falta o arquivo que já chegou", () => {
    const withInvoice = markFilesReceived(passport(), "invoice", 1);
    expect(summarizeForEstablishment(withInvoice).missing.map((item) => item.upload)).toEqual([
      "photo",
    ]);
  });

  it("lista dados que a equipe vai confirmar", () => {
    const { toConfirm } = summarizeForEstablishment(passport({ tariffGroup: "" }));
    expect(toConfirm).toContain("Grupo tarifário");
    expect(toConfirm).toContain("Potência disponível");
  });
});
