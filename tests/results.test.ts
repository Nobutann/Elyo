import { describe, it, expect } from "vitest";
import { formatBRL, formatMonths, flagLabel } from "@/lib/results";

describe("formatBRL", () => {
  it("rounds money only for display", () => {
    expect(formatBRL(345.9999999999999)).toBe("R$ 346");
    expect(formatBRL(12455.999999999996)).toBe("R$ 12.456");
  });

  it("keeps the minus sign for losses", () => {
    expect(formatBRL(-158)).toBe("-R$ 158");
  });
});

describe("formatMonths", () => {
  it("shows one decimal place", () => {
    expect(formatMonths(69.36416184971101)).toBe("69,4 meses");
  });

  it("shows 'sem retorno' for null", () => {
    expect(formatMonths(null)).toBe("sem retorno");
  });
});

describe("flagLabel", () => {
  it("translates every flag to a Portuguese label", () => {
    expect(flagLabel("over_budget")).toBe("Fora do orçamento");
    expect(flagLabel("over_target")).toBe("Fora da meta de retorno");
    expect(flagLabel("needs_demand_measurement")).toBe("Precisa medir demanda");
    expect(flagLabel("needs_electrical_check")).toBe("Precisa confirmar capacidade elétrica");
  });
});