import {
  applyOperatorCriteria,
  chargerTypes,
  type OperatorCriteria,
} from "@/lib/operator-criteria";
import { recommendNextStep, type DataPoint, type NextStep, type Passport } from "@/lib/passport";
import { establishmentTypes } from "@/lib/site";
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

const stepPriority: Record<NextStep, number> = {
  advance: 0,
  inspect: 1,
  request_data: 2,
  discard: 3,
};

export function suggestSites(
  sites: { id: string; passport: Passport }[],
  criteria: OperatorCriteria,
): string[] {
  return sites
    .map((site, index) => ({
      id: site.id,
      index,
      step: recommendNextStep(applyOperatorCriteria(site.passport, criteria)).step,
    }))
    .filter((site) => site.step !== "discard")
    .sort((a, b) => stepPriority[a.step] - stepPriority[b.step] || a.index - b.index)
    .slice(0, MAX_COMPARED)
    .map((site) => site.id);
}

export function summarizeCriteria(criteria: OperatorCriteria): string[] {
  const lines = [
    criteria.minPower !== null && `Potência mínima: ${criteria.minPower} kW`,
    criteria.chargerType && `Carregador: ${chargerTypes[criteria.chargerType]}`,
    criteria.regions.length > 0 && `Municípios: ${criteria.regions.join(", ")}`,
    criteria.siteTypes.length > 0 &&
      `Tipos de local: ${criteria.siteTypes.map((key) => establishmentTypes[key]).join(", ")}`,
    criteria.minSpots !== null && `Vagas mínimas: ${criteria.minSpots}`,
    criteria.requires24h && "Funcionamento 24 horas",
    criteria.requiresSecurity && "Vigilância ou controle de acesso",
  ].filter((line): line is string => typeof line === "string");
  return lines.length > 0 ? lines : ["Sem critérios definidos"];
}
