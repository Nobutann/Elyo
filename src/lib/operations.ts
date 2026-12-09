import { parseNumberField } from "./form";
import { createSimulationReport, reportForSavedSimulation } from "./report";
import { runSimulation } from "./simulation";
import type { SavedSimulation } from "./storage";

export const operationFields = {
  sessions: "Sessões pagas",
  soldKwh: "Energia vendida (kWh)",
  receipts: "Recebimentos de recarga (R$)",
  variableCosts: "Custos variáveis (R$)",
  fixedCosts: "Custos fixos e margem perdida de vagas (R$)",
  hoursOpen: "Horas abertas no mês",
  hoursAvailable: "Horas aptas para recarga",
};

export type OperationField = keyof typeof operationFields;
export type MonthlyDraft = Record<OperationField, string> & { month: string; periodClosed: boolean };
export type MonthlyTotals = Record<OperationField, number | null> & { month: string; periodClosed: boolean };

export function validMonth(value: string): boolean {
  return /^\d{4}-(0[1-9]|1[0-2])$/.test(value) && !value.startsWith("0000");
}

export function validateMonthlyDraft(draft: MonthlyDraft): { value: MonthlyTotals } | { error: string } {
  if (!validMonth(draft.month)) return { error: "Informe o mês no formato AAAA-MM." };
  const value: MonthlyTotals = {
    month: draft.month, periodClosed: draft.periodClosed, sessions: null, soldKwh: null, receipts: null,
    variableCosts: null, fixedCosts: null, hoursOpen: null, hoursAvailable: null,
  };
  for (const field of Object.keys(operationFields) as OperationField[]) {
    const parsed = parseNumberField(draft[field]);
    if (parsed.status === "empty") continue;
    if (parsed.status === "invalid" || !Number.isFinite(parsed.value) ||
        (field !== "receipts" && parsed.value < 0) ||
        (field === "sessions" && !Number.isSafeInteger(parsed.value))) {
      return { error: `Revise o valor de “${operationFields[field]}”.` };
    }
    value[field] = parsed.value;
  }
  if (value.hoursOpen !== null && value.hoursAvailable !== null && value.hoursAvailable > value.hoursOpen) {
    return { error: "As horas aptas precisam caber nas horas abertas do mês." };
  }
  if ((Object.keys(operationFields) as OperationField[]).every((field) => value[field] === null)) {
    return { error: "Informe pelo menos um dado do mês." };
  }
  return { value };
}

export function actualBalance(totals: MonthlyTotals): number | null {
  const { receipts, variableCosts, fixedCosts } = totals;
  if (receipts === null || variableCosts === null || fixedCosts === null) return null;
  return receipts - variableCosts - fixedCosts;
}

export function actualAvailability(totals: MonthlyTotals): number | null {
  const { hoursOpen, hoursAvailable } = totals;
  if (hoursOpen === null || hoursOpen <= 0 || hoursAvailable === null) return null;
  return hoursAvailable / hoursOpen;
}

export function remainingCapital(capex: number, months: MonthlyTotals[]): number | null {
  const balances = months.filter((month) => month.periodClosed).map(actualBalance).filter((balance) => balance !== null);
  if (!balances.length) return null;
  return Math.max(0, capex - balances.reduce((sum, balance) => sum + balance, 0));
}

const operatingAdoption = 0.3;

export function operatingBaseline(saved: SavedSimulation) {
  const report = reportForSavedSimulation(saved);
  const projection = report.scenarios.find((item) => item.adoption === operatingAdoption)?.projection;
  if (!projection || projection.monthly || !saved.assumptions) {
    return { projection, reconstructed: false };
  }
  const outcome = runSimulation(saved.input, saved.assumptions);
  const legacy = createSimulationReport(outcome, report.points).scenarios.find((item) => item.adoption === operatingAdoption)?.projection;
  if (legacy?.monthly && Math.abs(legacy.monthlyBalance - projection.monthlyBalance) < 0.000001) {
    return { projection: { ...projection, monthly: legacy.monthly }, reconstructed: true };
  }
  return { projection, reconstructed: false };
}
