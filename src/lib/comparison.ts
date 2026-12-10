import type { DataPoint, Passport } from "@/lib/passport";
import { dimensionLabels } from "@/lib/passport-labels";

export const MIN_COMPARED = 3;
export const MAX_COMPARED = 5;

export type ComparisonRow = {
  dimension: keyof Passport;
  field: string;
  points: (DataPoint | null)[];
};

export function buildComparisonRows(passports: Passport[]): ComparisonRow[] {
  const dimensions = Object.keys(dimensionLabels) as (keyof Passport)[];

  return dimensions.flatMap((dimension) => {
    const fields = new Set(
      passports.flatMap((passport) => Object.keys(passport[dimension])),
    );
    return [...fields].map((field) => ({
      dimension,
      field,
      points: passports.map((passport) => passport[dimension][field] ?? null),
    }));
  });
}
