import { defaultAssumptions } from "./defaults";
import { compareScales, type ScaleComparison } from "./results";
import type { ValidForm } from "./validate";

export type SimulationOutcome = {
  input: ValidForm;
  comparison: ScaleComparison[];
  assumptions: typeof defaultAssumptions;
};

export function runSimulation(v: ValidForm, assumptions = defaultAssumptions): SimulationOutcome {
  return {
    input: v,
    assumptions,
    comparison: compareScales({
      ...assumptions,
      pricePerKwh: v.pricing?.pricePerKwh ?? assumptions.pricePerKwh,
      activationFee: v.pricing?.activationFee,
      energyAndFeesPerKwh: v.energyCosts
        ? v.energyCosts.basePerKwh + v.energyCosts.extrasPerKwh
        : assumptions.energyAndFeesPerKwh,
      plugInVisitsPerDay: v.demandOrigin === "estimated" ? null : v.plugInVisitsPerDay,
      totalKw: v.totalKw,
      budget: v.budget,
      usableSpots: v.usableSpots,
      targetMonths: v.targetMonths,
      quote: v.quote,
    }),
  };
}
