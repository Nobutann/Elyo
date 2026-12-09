import { listLocalRecords, type LocalRecordStorage } from "./local-records";
import { operationFields, validMonth, type MonthlyTotals } from "./operations";
import type { SessionImport } from "./session-import";
import { createSimulationStore, type KeyValueStorage } from "./storage";

export type OperatingMonth = MonthlyTotals & {
  simulationId: string;
  revisionId: string;
  updatedAt: string;
  sessionImport: SessionImport | null;
};

function prefix(simulationId: string): string {
  return `elyo:operations:${encodeURIComponent(simulationId)}:`;
}

function readMonth(raw: string | null): OperatingMonth | null {
  try {
    const record: OperatingMonth | null = JSON.parse(raw ?? "null");
    if (!record || typeof record.month !== "string" || !validMonth(record.month) ||
        typeof record.simulationId !== "string" || typeof record.revisionId !== "string" ||
        typeof record.updatedAt !== "string" || typeof record.periodClosed !== "boolean") return null;
    if (!(Object.keys(operationFields) as (keyof typeof operationFields)[]).every((field) =>
      record[field] === null || Number.isFinite(record[field]))) return null;
    return record;
  } catch {
    return null;
  }
}

export function readOperatingMonths(storage: LocalRecordStorage, simulationId: string): OperatingMonth[] {
  return listLocalRecords(storage, prefix(simulationId), readMonth)
    .filter((record) => record.simulationId === simulationId)
    .sort((a, b) => b.month.localeCompare(a.month));
}

export function isOperatingMonthChange(key: string | null, simulationId: string): boolean {
  return key === null || key.startsWith(prefix(simulationId));
}

export function saveOperatingMonth(
  storage: KeyValueStorage,
  simulationId: string,
  totals: MonthlyTotals,
  sessionImport: SessionImport | null,
  knownRevision: string | null,
): OperatingMonth {
  if (!validMonth(totals.month) || !createSimulationStore(storage).get(simulationId)) {
    throw new Error("A ficha ou o mês não está disponível.");
  }
  const key = prefix(simulationId) + totals.month;
  const existing = readMonth(storage.getItem(key));
  if (existing && existing.revisionId !== knownRevision) {
    throw new Error("Esse mês já tem um registro ou foi atualizado. Abra o mês salvo para revisá-lo.");
  }
  const record = {
    ...totals,
    sessionImport,
    simulationId,
    revisionId: crypto.randomUUID(),
    updatedAt: new Date().toISOString(),
  };
  storage.setItem(key, JSON.stringify(record));
  return record;
}
