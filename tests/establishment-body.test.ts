import { describe, expect, it } from "vitest";
import { emptyEstablishmentForm } from "@/lib/establishment";
import { readEstablishmentForm } from "@/lib/establishment-body";

describe("readEstablishmentForm", () => {
  it("aceita um formulário completo", () => {
    const body = { ...emptyEstablishmentForm, name: "Hotel Teste", lgpdConsent: true };

    expect(readEstablishmentForm(body)).toEqual(body);
  });

  it("descarta campos que não são do formulário", () => {
    const body = { ...emptyEstablishmentForm, extra: "x" };

    expect(readEstablishmentForm(body)).toEqual(emptyEstablishmentForm);
  });

  it.each([null, "texto", 1, []])("recusa corpo que não é objeto: %j", (body) => {
    expect(readEstablishmentForm(body)).toBeNull();
  });

  it("recusa campo ausente", () => {
    const body: Record<string, unknown> = { ...emptyEstablishmentForm };
    delete body.name;

    expect(readEstablishmentForm(body)).toBeNull();
  });

  it("recusa campo com tipo errado", () => {
    expect(readEstablishmentForm({ ...emptyEstablishmentForm, spots: 6 })).toBeNull();
    expect(
      readEstablishmentForm({ ...emptyEstablishmentForm, lgpdConsent: "true" }),
    ).toBeNull();
  });
});