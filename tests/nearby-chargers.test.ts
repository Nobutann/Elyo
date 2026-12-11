import { describe, expect, it } from "vitest";
import type { ChargingReference } from "@/lib/charging-references";
import { nearbyChargersPoint } from "@/lib/nearby-chargers";

const reference = (publisher: string): ChargingReference => ({
  id: publisher,
  station: `Estação ${publisher}`,
  publisher,
  url: "https://exemplo.com",
  pricePerKwh: 2,
  activationFee: null,
  collectedAt: "2026-12-10T12:00:00Z",
  publishedDate: null,
});

const today = new Date("2026-12-10T15:00:00Z");

describe("nearbyChargersPoint", () => {
  it("estima pelos eletropostos publicados em Recife, com fonte e data", () => {
    const report = { references: [reference("Vatts"), reference("Vatts"), reference("Seguee")], unavailable: [] };
    expect(nearbyChargersPoint("Recife", report, today)).toEqual({
      value: "3 eletropostos públicos publicados em Recife",
      status: "estimated",
      source: "Mapa público de eletropostos (Vatts e Seguee), consultado em 10/12/2026",
    });
  });

  it("fica desconhecido fora de Recife, sem dados ou sem relatório", () => {
    const unknown = { value: null, status: "unknown", source: null };
    const report = { references: [reference("Vatts")], unavailable: [] };
    expect(nearbyChargersPoint("Olinda", report, today)).toEqual(unknown);
    expect(nearbyChargersPoint("Recife", { references: [], unavailable: ["x"] }, today)).toEqual(unknown);
    expect(nearbyChargersPoint("Recife", null, today)).toEqual(unknown);
  });

  it("usa singular para um eletroposto", () => {
    const report = { references: [reference("Vatts")], unavailable: [] };
    expect(nearbyChargersPoint("Recife", report, today).value).toBe(
      "1 eletroposto público publicado em Recife",
    );
  });
});
