import { parseNumberField } from "@/lib/form";
import type { DataPoint, Dimension, Passport } from "@/lib/passport";

const SOURCE = "Ficha do operador";

export const chargerTypes = {
  ac: "AC",
  dc: "DC",
  both: "AC e DC",
};

export type ChargerType = keyof typeof chargerTypes;

export type OperatorCriteriaFormValues = {
  name: string;
  minPower: string;
  chargerType: string;
  regions: string;
  requires24h: boolean;
  requiresSecurity: boolean;
};

export type OperatorCriteria = {
  name: string;
  minPower: number | null;
  chargerType: ChargerType | null;
  regions: string[];
  requires24h: boolean;
  requiresSecurity: boolean;
};

export type OperatorCriteriaErrors = Partial<
  Record<keyof OperatorCriteriaFormValues, string>
>;

export type OperatorCriteriaResult =
  | { ok: true; value: OperatorCriteria }
  | { ok: false; errors: OperatorCriteriaErrors };

export const emptyOperatorCriteriaForm: OperatorCriteriaFormValues = {
  name: "",
  minPower: "",
  chargerType: "",
  regions: "",
  requires24h: false,
  requiresSecurity: false,
};

const unknownPoint: DataPoint = { value: null, status: "unknown", source: null };

export function validateOperatorCriteria(
  form: OperatorCriteriaFormValues,
): OperatorCriteriaResult {
  const errors: OperatorCriteriaErrors = {};
  const minPower = parseNumberField(form.minPower);

  if (!form.name.trim()) errors.name = "Informe o nome do operador.";
  if (
    minPower.status === "invalid" ||
    (minPower.status === "ok" && minPower.value < 0)
  ) {
    errors.minPower = "Informe a potência mínima em kW ou deixe em branco.";
  }

  if (Object.keys(errors).length > 0) return { ok: false, errors };

  return {
    ok: true,
    value: {
      name: form.name.trim(),
      minPower: minPower.status === "ok" ? minPower.value : null,
      chargerType:
        form.chargerType in chargerTypes
          ? (form.chargerType as ChargerType)
          : null,
      regions: form.regions
        .split(",")
        .map((region) => region.trim())
        .filter(Boolean),
      requires24h: form.requires24h,
      requiresSecurity: form.requiresSecurity,
    },
  };
}

function knownValue(point: DataPoint | undefined): DataPoint["value"] {
  return point && point.status !== "unknown" ? point.value : null;
}

function normalize(text: string): string {
  return text
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .trim();
}

// met null = o local não tem o dado para comparar
function fitPoint(
  met: boolean | null,
  local: DataPoint | undefined,
  rule: string,
): DataPoint {
  if (met === null || !local) return unknownPoint;
  return {
    value: met,
    status: local.status,
    source: `Critério do operador: ${rule}`,
  };
}

export function applyOperatorCriteria(
  passport: Passport,
  criteria: OperatorCriteria,
): Passport {
  const fit: Dimension = {};

  if (criteria.chargerType) {
    fit.chargerType = {
      value: chargerTypes[criteria.chargerType],
      status: "declared",
      source: SOURCE,
    };
  }

  if (criteria.minPower !== null) {
    const local = passport.technical_energy.availablePower;
    const power = knownValue(local);
    const met = typeof power === "number" ? power >= criteria.minPower : null;
    fit.fitPower = fitPoint(met, local, `mínimo de ${criteria.minPower} kW`);
  }

  if (criteria.regions.length > 0) {
    const local = passport.territorial.city;
    const city = knownValue(local);
    const cityName =
      typeof city === "string" && city.includes("/") ? city.split("/")[0] : null;
    const met =
      cityName === null
        ? null
        : criteria.regions.map(normalize).includes(normalize(cityName));
    fit.fitRegion = fitPoint(met, local, `regiões ${criteria.regions.join(", ")}`);
  }

  if (criteria.requires24h) {
    const local = passport.technology_use.openingHours;
    const hours = knownValue(local);
    // O horário é texto livre no cadastro, só reconhece "24h" e "24 horas"
    const met =
      typeof hours === "string" ? /\b24\s*(h|hs|horas)\b/i.test(hours) : null;
    fit.fitHours = fitPoint(met, local, "funcionamento 24 horas");
  }

  if (criteria.requiresSecurity) {
    const local = passport.operational_risk.siteSecurity;
    const security = knownValue(local);
    const met = typeof security === "boolean" ? security : null;
    fit.fitSecurity = fitPoint(met, local, "vigilância ou controle de acesso");
  }

  return { ...passport, operator_fit: fit };
}