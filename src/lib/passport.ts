export type DataStatus = "documented" | "declared" | "estimated" | "unknown";

export type NextStep = "advance" | "request_data" | "inspect" | "discard";

export const documentTypes = ["invoice", "photo", "term", "map", "inspection"] as const;

export type DocumentType = (typeof documentTypes)[number];

export type DataPoint = {
  value: string | number | boolean | null;
  status: DataStatus;
  source: string | null;
  documentType?: DocumentType;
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

export const passportFields = {
  territorial: [
    "city",
    "neighborhood",
    "establishmentType",
    "address",
    "nearbyChargers",
    "insideServiceRegion",
  ],
  technical_energy: [
    "invoice",
    "tariffGroup",
    "availablePower",
    "utility",
    "contractedDemand",
    "networkCapacity",
  ],
  technology_use: [
    "spots",
    "openingHours",
    "dwellTime",
    "compatibleCharging",
    "floorType",
    "spotCover",
  ],
  operational_risk: [
    "siteSecurity",
    "lighting",
    "theftHistory",
    "accessControl",
    "photos",
  ],
  commercial_readiness: [
    "ownerInterest",
    "lgpdConsent",
    "decisionMaker",
    "ownerAuthorization",
    "revenueModel",
  ],
  operator_fit: [
    "fitPower",
    "fitRegion",
    "fitHours",
    "fitSecurity",
    "chargerType",
    "fitSiteType",
    "fitMinSpots",
    "fitChargerDwell",
  ],
} as const satisfies Record<keyof Passport, readonly string[]>;

export const NETWORK_CAPACITY_SOURCE = "Só vistoria ou engenheiro habilitado";

export type NextStepReason =
  | "owner_not_interested"
  | "no_available_power"
  | "operator_criterion_not_met"
  | "outside_service_region"
  | "invoice_missing"
  | "tariff_group_unknown"
  | "owner_interest_unknown"
  | "consent_unknown"
  | "consent_denied"
  | "power_unknown"
  | "power_estimated"
  | "security_unknown"
  | "operator_criterion_estimated"
  | "critical_data_known";

export type NextStepRecommendation = {
  step: NextStep;
  reasons: NextStepReason[];
};

const unknownPoint = (source: string | null = null): DataPoint => ({
  value: null,
  status: "unknown",
  source,
});

// Passaportes antigos podem não ter o campo ou a dimensão
export function normalizePassport(passport: Passport): Passport {
  const dimensions = Object.keys(passportFields) as (keyof Passport)[];
  const result = {} as Passport;
  for (const dimension of dimensions) {
    const current = passport[dimension] ?? {};
    const filled: Dimension = {};
    for (const field of passportFields[dimension]) {
      filled[field] = current[field] ?? unknownPoint();
    }
    result[dimension] = { ...filled, ...current };
  }
  result.technical_energy.networkCapacity = unknownPoint(NETWORK_CAPACITY_SOURCE);
  return result;
}

function pointOf(
  passport: Passport,
  dimension: keyof Passport,
  field: string,
): DataPoint {
  return passport[dimension]?.[field] ?? unknownPoint();
}

const isKnown = (point: DataPoint) => point.status !== "unknown";

const fitFields: readonly string[] = passportFields.operator_fit.filter(
  (field) => field.startsWith("fit"),
);

export function recommendNextStep(passport: Passport): NextStepRecommendation {
  const ownerInterest = pointOf(passport, "commercial_readiness", "ownerInterest");
  const consent = pointOf(passport, "commercial_readiness", "lgpdConsent");
  const power = pointOf(passport, "technical_energy", "availablePower");
  const region = pointOf(passport, "territorial", "insideServiceRegion");
  const unmetCriteria = fitFields
    .map((field) => pointOf(passport, "operator_fit", field))
    .filter((point) => isKnown(point) && point.value === false);

  const discard: NextStepReason[] = [];
  if (isKnown(ownerInterest) && ownerInterest.value === false) {
    discard.push("owner_not_interested");
  }
  if (isKnown(power) && power.value === 0) discard.push("no_available_power");
  if (
    unmetCriteria.some(
      (point) => point.status === "documented" || point.status === "declared",
    )
  ) {
    discard.push("operator_criterion_not_met");
  }
  if (isKnown(region) && region.value === false) {
    discard.push("outside_service_region");
  }
  if (discard.length > 0) return { step: "discard", reasons: discard };

  const requestData: NextStepReason[] = [];
  // A fatura só conta quando o arquivo foi recebido
  if (pointOf(passport, "technical_energy", "invoice").status !== "documented") {
    requestData.push("invoice_missing");
  }
  if (!isKnown(pointOf(passport, "technical_energy", "tariffGroup"))) {
    requestData.push("tariff_group_unknown");
  }
  if (!isKnown(ownerInterest)) requestData.push("owner_interest_unknown");
  if (!isKnown(consent)) requestData.push("consent_unknown");
  else if (consent.value === false) requestData.push("consent_denied");
  if (requestData.length > 0) {
    return { step: "request_data", reasons: requestData };
  }

  const inspect: NextStepReason[] = [];
  if (!isKnown(power)) inspect.push("power_unknown");
  else if (power.status === "estimated") inspect.push("power_estimated");
  if (!isKnown(pointOf(passport, "operational_risk", "siteSecurity"))) {
    inspect.push("security_unknown");
  }
  if (unmetCriteria.some((point) => point.status === "estimated")) {
    inspect.push("operator_criterion_estimated");
  }
  if (inspect.length > 0) return { step: "inspect", reasons: inspect };

  return { step: "advance", reasons: ["critical_data_known"] };
}
