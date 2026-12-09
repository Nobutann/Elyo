import type { Flag, SimulateResult } from "./calc";
import { runSimulation, type SimulationOutcome } from "./simulation";
import type { SavedSimulation } from "./storage";
import { assessViability } from "./viability";

export type MonthlyProjection = {
  sessions: number;
  soldKwh: number;
  receipts: number;
  variableCosts: number;
  fixedCosts: number;
};

type ReportScenario = {
  adoption: number;
  projection: { monthlyBalance: number; paybackMonths: number | null; monthly?: MonthlyProjection } | null;
  alerts: Flag[];
};

function monthlyProjection(result: SimulateResult, { input, assumptions }: SimulationOutcome): MonthlyProjection {
  const sessions = result.servedPerDay * assumptions.daysOpen;
  const soldKwh = sessions * result.kwhPerSession;
  const price = input.pricing?.pricePerKwh ?? assumptions.pricePerKwh;
  const activation = input.pricing?.activationFee ?? 0;
  const variable = input.energyCosts
    ? input.energyCosts.basePerKwh + input.energyCosts.extrasPerKwh
    : assumptions.energyAndFeesPerKwh;

  return {
    sessions,
    soldKwh,
    receipts: soldKwh * price + sessions * activation,
    variableCosts: soldKwh * variable,
    fixedCosts: result.fixedCosts + assumptions.lostParkingMargin,
  };
}

export type SimulationReport = {
  points: number;
  capex: number;
  requiredSessionsPerMonth: number | null;
  requiredAdoption: number | null;
  maxInvestment: number | null;
  blocked: boolean;
  scenarios: ReportScenario[];
  assessment: ReturnType<typeof assessViability>;
};

export function createSimulationReport(outcome: SimulationOutcome, points?: number): SimulationReport {
  const { comparison, assumptions, input } = outcome;
  const scale = comparison.find((item) => item.points === points) ?? comparison[0];
  const median = scale.scenarios[1].evaluation;

  return {
    points: scale.points,
    capex: scale.capex,
    requiredSessionsPerMonth: scale.requiredSessionsPerMonth,
    requiredAdoption: scale.requiredAdoption,
    maxInvestment: median.maxInvestment,
    blocked: median.flags.includes("not_enough_spots"),
    scenarios: scale.scenarios.map(({ adoption, evaluation }) => ({
      adoption,
      projection: evaluation.result && {
        monthlyBalance: evaluation.result.monthlyBalance,
        paybackMonths: evaluation.result.paybackMonths,
        monthly: monthlyProjection(evaluation.result, outcome),
      },
      alerts: evaluation.flags,
    })),
    assessment: assessViability(input, scale, assumptions),
  };
}

export function reportForSavedSimulation(saved: SavedSimulation): SimulationReport {
  return saved.report ?? createSimulationReport(runSimulation(saved.input, saved.assumptions));
}

export function simulationReportUrl(id: string): string {
  return `/ficha/${encodeURIComponent(id)}`;
}
