import { parseNumberField } from "@/lib/form";
import type { DataPoint, DataStatus, Passport } from "@/lib/passport";
import { statusLabels } from "@/lib/passport-labels";

export const booleanFields = ["siteSecurity", "ownerInterest", "lgpdConsent"];
export const numberFields = ["spots", "availablePower"];

export function editableFields(passport: Passport) {
  return (Object.keys(passport) as (keyof Passport)[])
    .filter((dimension) => dimension !== "operator_fit")
    .flatMap((dimension) =>
      Object.keys(passport[dimension]).map((field) => ({ dimension, field })),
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
  passport: Passport,
  body: unknown,
): Passport | null {
  if (typeof body !== "object" || body === null) return null;
  const input = body as Record<string, unknown>;
  const text = (key: string) => {
    const value = input[key];
    return typeof value === "string" ? value.trim() : "";
  };

  const target = editableFields(passport).find(
    (item) => item.field === text("field"),
  );
  const status = text("status");
  if (!target || !Object.hasOwn(statusLabels, status)) return null;

  let point: DataPoint = { value: null, status: "unknown", source: null };
  if (status !== "unknown") {
    const value = parseValue(target.field, text("value"));
    const source = text("source");
    if (value === null || !source) return null;
    point = { value, status: status as DataStatus, source };
  }

  return {
    ...passport,
    [target.dimension]: {
      ...passport[target.dimension],
      [target.field]: point,
    },
  };
}