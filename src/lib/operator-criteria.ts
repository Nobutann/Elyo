import { parseNumberField } from "@/lib/form";
import type { DataPoint, Dimension, Passport } from "@/lib/passport";
import { establishmentTypes, rmrCities } from "@/lib/site";

const SOURCE = "Ficha do operador";

export const chargerTypes = {
  ac: "AC",
  dc: "DC",
  both: "AC e DC",
};

export type ChargerType = keyof typeof chargerTypes;

export type SiteType = keyof typeof establishmentTypes;

export type OperatorCriteriaFormValues = {
  name: string;
  minPower: string;
  chargerType: string;
  regions: string[];
  siteTypes: string[];
  minSpots: string;
  requires24h: boolean;
  requiresSecurity: boolean;
};

export type OperatorCriteria = {
  name: string;
  minPower: number | null;
  chargerType: ChargerType | null;
  regions: string[];
  siteTypes: SiteType[];
  minSpots: number | null;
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
  regions: [],
  siteTypes: [],
  minSpots: "",
  requires24h: false,
  requiresSecurity: false,
};

const unknownPoint: DataPoint = { value: null, status: "unknown", source: null };

export function readOperatorCriteriaForm(body: unknown): OperatorCriteriaFormValues | null {
  if (typeof body !== "object" || body === null || Array.isArray(body)) return null;
  const input = body as Record<string, unknown>;
  const form: Record<string, unknown> = {};
  for (const [key, empty] of Object.entries(emptyOperatorCriteriaForm)) {
    const value = input[key];
    const valid = Array.isArray(empty)
      ? Array.isArray(value) && value.every((item) => typeof item === "string")
      : typeof value === typeof empty;
    if (!valid) return null;
    form[key] = value;
  }
  return form as OperatorCriteriaFormValues;
}

export function validateOperatorCriteria(
  form: OperatorCriteriaFormValues,
): OperatorCriteriaResult {
  const errors: OperatorCriteriaErrors = {};
  const minPower = parseNumberField(form.minPower);
  const minSpots = parseNumberField(form.minSpots);

  if (!form.name.trim()) errors.name = "Informe o nome do operador.";
  if (
    minPower.status === "invalid" ||
    (minPower.status === "ok" && minPower.value < 0)
  ) {
    errors.minPower = "Informe a potência mínima em kW ou deixe em branco.";
  }
  if (
    minSpots.status === "invalid" ||
    (minSpots.status === "ok" && (minSpots.value < 0 || !Number.isInteger(minSpots.value)))
  ) {
    errors.minSpots = "Informe um número inteiro de vagas ou deixe em branco.";
  }
  if (form.regions.some((city) => !rmrCities.includes(city))) {
    errors.regions = "Escolha municípios da Região Metropolitana do Recife.";
  }
  if (form.siteTypes.some((type) => !Object.hasOwn(establishmentTypes, type))) {
    errors.siteTypes = "Escolha tipos de local da lista.";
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
      regions: [...form.regions],
      siteTypes: form.siteTypes as SiteType[],
      minSpots: minSpots.status === "ok" ? minSpots.value : null,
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

  if (criteria.siteTypes.length > 0) {
    const local = passport.territorial.establishmentType;
    const type = knownValue(local);
    const wanted = criteria.siteTypes.map((key) => establishmentTypes[key]);
    const met = typeof type === "string" ? wanted.includes(type) : null;
    fit.fitSiteType = fitPoint(met, local, `tipos de local ${wanted.join(", ")}`);
  }

  if (criteria.minSpots !== null) {
    const local = passport.technology_use.spots;
    const spots = knownValue(local);
    const met = typeof spots === "number" ? spots >= criteria.minSpots : null;
    fit.fitMinSpots = fitPoint(met, local, `mínimo de ${criteria.minSpots} vagas`);
  }

  if (criteria.chargerType) {
    // A recarga compatível vem da permanência: AC para longa, DC para curta
    const compatible = knownValue(passport.technology_use.compatibleCharging);
    const needs =
      typeof compatible === "string" ? (compatible.startsWith("DC") ? "dc" : "ac") : null;
    if (needs === null) {
      fit.fitChargerDwell = unknownPoint;
    } else {
      fit.fitChargerDwell = {
        value: criteria.chargerType === "both" || criteria.chargerType === needs,
        status: "estimated",
        source: `Critério do operador: carregador ${chargerTypes[criteria.chargerType]} comparado com a permanência`,
      };
    }
  }

  return { ...passport, operator_fit: fit };
}