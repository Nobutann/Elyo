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

export function baseCapex(points: number): number {
  return 6000 + 9000 * points;
}

export type SimulateInput = {
  points: number;
  plugInVisitsPerDay: number;
  adoption: number;
  hoursOpen: number;
  hoursPerVisit: number;
  daysOpen: number;
  desiredKwh: number;
  vehicleKw: number;
  pointKw: number;
  totalKw: number;
  pricePerKwh: number;
  energyAndFeesPerKwh: number;
  fixedPerSite: number;
  fixedPerPoint: number;
  lostParkingMargin: number;
  capex?: number;
};

export type SimulateResult = {
  demandPerDay: number;
  servedPerDay: number;
  kwhPerSession: number;
  margin: number;
  fixedCosts: number;
  capex: number;
  monthlyBalance: number;
  paybackMonths: number | null;
};

export function simulate(input: SimulateInput): SimulateResult {
  const demand = demandPerDay(input);
  const served = servedSessionsPerDay({
    demand,
    points: input.points,
    hoursOpen: input.hoursOpen,
    hoursPerVisit: input.hoursPerVisit,
  });
  const kwh = energyPerSession({
    desiredKwh: input.desiredKwh,
    powerPerCarKw: powerPerCar({
      vehicleKw: input.vehicleKw,
      pointKw: input.pointKw,
      totalKw: input.totalKw,
      simultaneousCars: input.points,
    }),
    hoursPerVisit: input.hoursPerVisit,
  });
  const margin = marginPerSession({
    kwhPerSession: kwh,
    pricePerKwh: input.pricePerKwh,
    energyCostPerKwh: input.energyAndFeesPerKwh,
    variableFeePerKwh: 0,
  });
  const fixed = fixedCosts({
    points: input.points,
    perSite: input.fixedPerSite,
    perPoint: input.fixedPerPoint,
  });
  const capex = input.capex ?? baseCapex(input.points);
  const balance = monthlyBalance({
    sessionsPerDay: served,
    daysOpen: input.daysOpen,
    margin,
    fixedCosts: fixed,
    lostParkingMargin: input.lostParkingMargin,
  });
  return {
    demandPerDay: demand,
    servedPerDay: served,
    kwhPerSession: kwh,
    margin,
    fixedCosts: fixed,
    capex,
    monthlyBalance: balance,
    paybackMonths: paybackMonths({ capex, monthlyBalance: balance }),
  };
}

export type PowerPerCarInput = {
  vehicleKw: number;
  pointKw: number;
  totalKw: number;
  simultaneousCars: number;
};

export function powerPerCar(input: PowerPerCarInput): number {
  const { vehicleKw, pointKw, totalKw, simultaneousCars } = input;
  return Math.min(vehicleKw, pointKw, totalKw / simultaneousCars);
}

export type EnergyPerSessionInput = {
  desiredKwh: number;
  powerPerCarKw: number;
  hoursPerVisit: number;
};

export function energyPerSession(input: EnergyPerSessionInput): number {
  const { desiredKwh, powerPerCarKw, hoursPerVisit } = input;
  return Math.min(desiredKwh, powerPerCarKw * hoursPerVisit);
}

export type DemandInput = {
  plugInVisitsPerDay: number;
  adoption: number;
};

export function demandPerDay(input: DemandInput): number {
  return input.plugInVisitsPerDay * input.adoption;
}

export type ServedSessionsInput = {
  demand: number;
  points: number;
  hoursOpen: number;
  hoursPerVisit: number;
};

export function servedSessionsPerDay(input: ServedSessionsInput): number {
  const { demand, points, hoursOpen, hoursPerVisit } = input;
  const capacity = points * Math.floor(hoursOpen / hoursPerVisit);
  return Math.min(demand, capacity);
}