import {
  normalizePassport,
  passportFields,
  type DataPoint,
  type DataStatus,
  type Dimension,
  type Passport,
} from "@/lib/passport";

export type PassportPreview = { title: string; passport: Passport };

const HIDDEN_VALUE = "Liberado ao avançar";

// Campos cujo valor pode identificar o local
const hiddenFields = new Set(["address", "invoice", "photos", "decisionMaker"]);

const genericSources: Record<DataStatus, string | null> = {
  documented: "Documento conferido pela Elyo",
  declared: "Informado pelo estabelecimento",
  estimated: "Estimativa da Elyo",
  unknown: null,
};

function anonymize(field: string, point: DataPoint): DataPoint {
  const known = point.status !== "unknown";
  return {
    value: known && hiddenFields.has(field) ? HIDDEN_VALUE : known ? point.value : null,
    status: point.status,
    source: genericSources[point.status],
  };
}

function knownText(point: DataPoint): string | null {
  return point.status !== "unknown" && typeof point.value === "string" && point.value.trim()
    ? point.value.trim()
    : null;
}

export function toPreview(stored: Passport): PassportPreview {
  const full = normalizePassport(stored);
  const passport = {} as Passport;
  for (const dimension of Object.keys(passportFields) as (keyof Passport)[]) {
    const fields: Dimension = {};
    for (const field of passportFields[dimension]) {
      fields[field] = anonymize(field, full[dimension][field]);
    }
    passport[dimension] = fields;
  }

  const { establishmentType, neighborhood, city } = full.territorial;
  const place = knownText(neighborhood) ?? knownText(city)?.split("/")[0] ?? null;
  const title = [knownText(establishmentType), place].filter(Boolean).join(" · ");

  return { title: title || "Local sem descrição", passport };
}

export function previewLetter(index: number): string {
  let letters = "";
  for (let n = index; n >= 0; n = Math.floor(n / 26) - 1) {
    letters = String.fromCharCode(65 + (n % 26)) + letters;
  }
  return letters;
}
