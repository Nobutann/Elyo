export type DataStatus = "documented" | "declared" | "estimated" | "unknown";

export type NextStep = "advance" | "request_data" | "inspect" | "discard";

export type DataPoint = {
  value: string | number | boolean | null;
  status: DataStatus;
  source: string | null;
};

export type Dimension = Record<string, DataPoint>;

export type Passport = {
  territorial: Dimension;
  technical_energy: Dimension;
  technology_use: Dimension;
  operational_risk: Dimension;
  commercial_readiness: Dimension;
  operator_fit: Dimension;
};

// Campo ausente conta como desconhecido
function isUnknown(point: DataPoint | undefined): boolean {
  return point === undefined || point.status === "unknown";
}

// Só medição em campo confirma, dado estimado não basta
function needsInspection(point: DataPoint | undefined): boolean {
  return isUnknown(point) || point?.status === "estimated";
}

export function recommendNextStep(passport: Passport): NextStep {
  const { technical_energy: energy, commercial_readiness: commercial } =
    passport;
  const { operational_risk: risk } = passport;

  const ownerInterest = commercial.ownerInterest;
  const availablePower = energy.availablePower;

  if (!isUnknown(ownerInterest) && ownerInterest.value === false) {
    return "discard";
  }
  if (!isUnknown(availablePower) && availablePower.value === 0) {
    return "discard";
  }

  if (
    Object.values(passport.operator_fit).some((point) => point.value === false)
  ) {
    return "discard";
  }

  const lgpdConsent = commercial.lgpdConsent;
  if (
    isUnknown(energy.invoice) ||
    isUnknown(energy.tariffGroup) ||
    isUnknown(ownerInterest) ||
    isUnknown(lgpdConsent) ||
    lgpdConsent.value === false
  ) {
    return "request_data";
  }

  if (needsInspection(availablePower) || isUnknown(risk.siteSecurity)) {
    return "inspect";
  }

  return "advance";
}