import { parseNumberField } from "@/lib/form";
import {
  documentTypes,
  normalizePassport,
  passportFields,
  type DataPoint,
  type DataStatus,
  type DocumentType,
  type Passport,
} from "@/lib/passport";
import { statusLabels } from "@/lib/passport-labels";

export const booleanFields = [
  "siteSecurity",
  "ownerInterest",
  "lgpdConsent",
  "insideServiceRegion",
  "lighting",
  "theftHistory",
  "accessControl",
  "ownerAuthorization",
];
export const numberFields = ["spots", "availablePower", "contractedDemand"];

const lockedFields = new Set(["networkCapacity"]);

export type PassportChange = {
  dimension: keyof Passport;
  field: string;
  previous: DataPoint;
  next: DataPoint;
};

export function editableFields() {
  return (Object.keys(passportFields) as (keyof Passport)[])
    .filter((dimension) => dimension !== "operator_fit")
    .flatMap((dimension) =>
      passportFields[dimension]
        .filter((field) => !lockedFields.has(field))
        .map((field) => ({ dimension, field })),
    );
}

function parseValue(field: string, raw: string): DataPoint["value"] {
  if (booleanFields.includes(field)) {
    if (raw === "yes") return true;
    return raw === "no" ? false : null;
  }
  if (numberFields.includes(field)) {
    const parsed = parseNumberField(raw);
    if (parsed.status !== "ok" || parsed.value < 0) return null;
    if (field === "spots" && !Number.isInteger(parsed.value)) return null;
    return parsed.value;
  }
  return raw || null;
}

export function applyPassportUpdate(
  stored: Passport,
  body: unknown,
): { passport: Passport; change: PassportChange } | null {
  if (typeof body !== "object" || body === null) return null;
  const input = body as Record<string, unknown>;
  const text = (key: string) => {
    const value = input[key];
    return typeof value === "string" ? value.trim() : "";
  };

  const target = editableFields().find((item) => item.field === text("field"));
  const status = text("status");
  if (!target || !Object.hasOwn(statusLabels, status)) return null;

  let next: DataPoint = { value: null, status: "unknown", source: null };
  if (status !== "unknown") {
    const value = parseValue(target.field, text("value"));
    const source = text("source");
    if (value === null || !source) return null;
    next = { value, status: status as DataStatus, source };
    if (status === "documented") {
      const documentType = text("documentType");
      if (!(documentTypes as readonly string[]).includes(documentType)) return null;
      next.documentType = documentType as DocumentType;
    }
  }

  const passport = normalizePassport(stored);
  const previous = passport[target.dimension][target.field];
  return {
    passport: {
      ...passport,
      [target.dimension]: { ...passport[target.dimension], [target.field]: next },
    },
    change: { dimension: target.dimension, field: target.field, previous, next },
  };
}
