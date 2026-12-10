import { describe, expect, it } from "vitest";
import { buildComparisonRows } from "@/lib/comparison";
import type { DataPoint, Passport } from "@/lib/passport";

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
