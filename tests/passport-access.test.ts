import { describe, expect, it } from "vitest";
import { canOpenFullPassport, type AccessGrant } from "@/lib/passport-access";

const grant = (overrides: Partial<AccessGrant> = {}): AccessGrant => ({
  establishmentId: "local-1",
  decision: "advance",
  acceptedAt: "2026-12-10T12:00:00Z",
  ...overrides,
});

describe("canOpenFullPassport", () => {
  it("a equipe sempre abre", () => {
    expect(canOpenFullPassport({ isTeam: true, establishmentId: "local-1", grant: null })).toBe(true);
  });

  it("sem equipe e sem token não abre", () => {
    expect(canOpenFullPassport({ isTeam: false, establishmentId: "local-1", grant: null })).toBe(false);
  });

  it("abre com o token de quem avançou neste local", () => {
    expect(canOpenFullPassport({ isTeam: false, establishmentId: "local-1", grant: grant() })).toBe(true);
  });

  it("não abre com token de outro local", () => {
    expect(
      canOpenFullPassport({ isTeam: false, establishmentId: "local-2", grant: grant() }),
    ).toBe(false);
  });

  it("não abre com decisão diferente de avançar", () => {
    for (const decision of ["request_data", "inspect", "discard"] as const) {
      expect(
        canOpenFullPassport({ isTeam: false, establishmentId: "local-1", grant: grant({ decision }) }),
      ).toBe(false);
    }
  });

  it("não abre sem data de aceite", () => {
    expect(
      canOpenFullPassport({ isTeam: false, establishmentId: "local-1", grant: grant({ acceptedAt: null }) }),
    ).toBe(false);
  });
});
