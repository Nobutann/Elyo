import type { Flag } from "./calc";
import { runSimulation, type SimulationOutcome } from "./simulation";
import type { SavedSimulation } from "./storage";
import { assessViability } from "./viability";

type ReportScenario = {
  adoption: number;
  projection: { monthlyBalance: number; paybackMonths: number | null } | null;
  alerts: Flag[];
};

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
