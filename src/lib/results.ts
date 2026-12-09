import { evaluateScenario, baseCapex, type EvaluateInput, type EvaluateResult, type Flag } from "./calc";
import type { AppliedQuote } from "./quotes";

const brl = new Intl.NumberFormat("pt-BR", {
  style: "currency",
  currency: "BRL",
  maximumFractionDigits: 0,
});

export function formatBRL(value: number): string {
  const text = brl.format(Math.abs(value)).replace(/\u00a0/g, " ");
  return value < 0 ? `-${text}` : text;
}

export function formatMonths(months: number | null): string {
  if (months === null) return "sem retorno";
  return `${months.toFixed(1).replace(".", ",")} meses`;
}

const flagLabels: Record<Flag, string> = {
  over_budget: "Fora do orçamento",
  not_enough_spots: "Vagas insuficientes",
  no_finite_target: "Nenhuma meta de vendas recupera o investimento",
  no_payback: "Sem retorno",
  over_target: "Fora da meta de retorno",
  needs_demand_measurement: "Precisa medir demanda",
  needs_electrical_check: "Precisa confirmar capacidade elétrica",
};

export function flagLabel(flag: Flag): string {
  return flagLabels[flag];
}

export function requiredSessionsPerMonth(perDay: number, daysOpen: number): number {
  // A tolerância evita que ruído de ponto flutuante empurre o resultado para cima.
  return Math.ceil(perDay * daysOpen - 1e-9);
}

export function requiredAdoption(
  sessionsPerMonth: number,
  visitsPerDay: number | null,
  daysOpen: number,
): number | null {
  if (visitsPerDay === null || visitsPerDay <= 0) return null;
  return sessionsPerMonth / (visitsPerDay * daysOpen);
}

export const scales = [2, 4, 8, 10];
export const adoptionScenarios = [0.1, 0.3, 0.6];

export type ComparisonInput = Omit<EvaluateInput, "points" | "adoption" | "capex"> & {
  quote?: AppliedQuote;
};

export type ScaleComparison = {
  points: number;
  capex: number;
  requiredSessionsPerMonth: number | null;
  requiredAdoption: number | null;
  scenarios: { adoption: number; evaluation: EvaluateResult }[];
};

export function compareScales({ quote, ...input }: ComparisonInput): ScaleComparison[] {
  return scales.map((points) => {
    const terms = quote?.points === points ? quote : undefined;
    const capex = terms?.installationCost ?? baseCapex(points);
    const fixedCosts = terms
      ? { fixedPerSite: terms.monthlyFixedCost, fixedPerPoint: 0 }
      : { fixedPerSite: input.fixedPerSite, fixedPerPoint: input.fixedPerPoint };
    const scenarios = adoptionScenarios.map((adoption) => ({
      adoption,
      evaluation: evaluateScenario({ ...input, ...fixedCosts, points, adoption, capex }),
    }));

    const perDay = scenarios[0].evaluation.requiredSessionsPerDay;
    const perMonth = Number.isFinite(perDay)
      ? requiredSessionsPerMonth(perDay, input.daysOpen)
      : null;

    return {
      points,
      capex,
      requiredSessionsPerMonth: perMonth,
      requiredAdoption:
        perMonth === null
          ? null
          : requiredAdoption(perMonth, input.plugInVisitsPerDay, input.daysOpen),
      scenarios,
    };
  });
}
