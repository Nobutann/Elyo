export type MarginInput = {
  kwhPerSession: number;
  pricePerKwh: number;
  energyCostPerKwh: number;
  variableFeePerKwh: number;
};

export function marginPerSession(input: MarginInput): number {
  const { kwhPerSession, pricePerKwh, energyCostPerKwh, variableFeePerKwh } = input;
  return kwhPerSession * (pricePerKwh - energyCostPerKwh - variableFeePerKwh);
}

export type FixedCostsInput = {
  points: number;
  perSite: number;
  perPoint: number;
};

export function fixedCosts(input: FixedCostsInput): number {
  const { points, perSite, perPoint } = input;
  return perSite + points * perPoint;
}

export type MonthlyBalanceInput = {
  sessionsPerDay: number;
  daysOpen: number;
  margin: number;
  fixedCosts: number;
  lostParkingMargin: number;
};

export function monthlyBalance(input: MonthlyBalanceInput): number {
  const { sessionsPerDay, daysOpen, margin, fixedCosts, lostParkingMargin } = input;
  return sessionsPerDay * daysOpen * margin - fixedCosts - lostParkingMargin;
}

export type PaybackInput = {
  capex: number;
  monthlyBalance: number;
};

export function paybackMonths(input: PaybackInput): number | null {
  const { capex, monthlyBalance } = input;
  if (monthlyBalance <= 0) return null;
    return capex / monthlyBalance;
}

export type MaxInvestmentInput = {
  monthlyBalance: number;
  targetMonths: number;
};

export function maxInvestment(input: MaxInvestmentInput): number {
  const { monthlyBalance, targetMonths } = input;
  if (monthlyBalance <= 0) return 0;
  return monthlyBalance * targetMonths;
}

export type SessionsForTargetInput = {
  fixedCosts: number;
  lostParkingMargin: number;
  margin: number;
  daysOpen: number;
  capex?: number;
  targetMonths?: number;
};

export function sessionsPerDayForTarget(input: SessionsForTargetInput): number {
  const { fixedCosts, lostParkingMargin, margin, daysOpen, capex, targetMonths } = input;
  const capitalPerMonth =
    capex !== undefined && targetMonths !== undefined ? capex / targetMonths : 0;
  return (fixedCosts + lostParkingMargin + capitalPerMonth) / (margin * daysOpen);
}