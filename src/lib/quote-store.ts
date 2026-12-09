import { listLocalRecords, type LocalRecordStorage } from "./local-records";
import { isCompleteQuote, isStoredQuote, type Quote, type QuoteTerms } from "./quotes";
import { createSimulationReport, reportForSavedSimulation } from "./report";
import { runSimulation } from "./simulation";
import { createSimulationStore, type KeyValueStorage } from "./storage";

const prefix = "elyo:quote:";

function quotePrefix(simulationId: string): string {
  return `${prefix}${encodeURIComponent(simulationId)}:`;
}

function readQuote(raw: string | null): Quote | null {
  try {
    const data: unknown = JSON.parse(raw ?? "null");
    return isStoredQuote(data) ? data : null;
  } catch {
    return null;
  }
}

export function listQuotes(storage: LocalRecordStorage, simulationId: string): Quote[] {
  return listLocalRecords(storage, quotePrefix(simulationId), readQuote)
    .filter((quote) => quote.simulationId === simulationId)
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt) || b.id.localeCompare(a.id));
}

export function isQuoteChange(key: string | null, simulationId: string): boolean {
  return key === null || key.startsWith(quotePrefix(simulationId));
}

export function recordQuote(storage: KeyValueStorage, simulationId: string, terms: QuoteTerms): Quote {
  const saved = createSimulationStore(storage).get(simulationId);
  if (!saved) throw new Error("A versão da simulação não está disponível no histórico.");

  const quote = {
    ...terms,
    id: crypto.randomUUID(),
    simulationId,
    createdAt: new Date().toISOString(),
    points: reportForSavedSimulation(saved).points,
  };
  if (!isStoredQuote(quote)) throw new Error("Confira os dados da cotação.");
  storage.setItem(quotePrefix(simulationId) + quote.id, JSON.stringify(quote));
  return quote;
}

export function updatePendingQuote(storage: KeyValueStorage, simulationId: string, quoteId: string, terms: QuoteTerms): Quote {
  const key = quotePrefix(simulationId) + quoteId;
  const pending = readQuote(storage.getItem(key));
  if (!pending || pending.simulationId !== simulationId || isCompleteQuote(pending) ||
      !createSimulationStore(storage).get(simulationId)) {
    throw new Error("A proposta pendente não está mais disponível.");
  }
  const quote = { ...pending, ...terms };
  if (!isStoredQuote(quote)) throw new Error("Confira os dados da cotação.");
  storage.setItem(key, JSON.stringify(quote));
  return quote;
}

export function saveQuoteRevision(storage: KeyValueStorage, simulationId: string, quoteId: string) {
  const store = createSimulationStore(storage);
  const saved = store.get(simulationId);
  const quote = readQuote(storage.getItem(quotePrefix(simulationId) + quoteId));
  if (!saved || !quote || quote.simulationId !== simulationId || !isCompleteQuote(quote)) {
    throw new Error("Confirme os custos e a versão da proposta.");
  }
  if (reportForSavedSimulation(saved).points !== quote.points) {
    throw new Error("A escala da proposta precisa corresponder à ficha.");
  }
  const existing = store.list().find((entry) =>
    entry.previousVersionId === simulationId && entry.input.quote?.id === quoteId);
  if (existing) return existing;

  const outcome = runSimulation({ ...saved.input, quote }, saved.assumptions);
  return store.save(outcome.input, outcome.assumptions, createSimulationReport(outcome, quote.points), simulationId);
}
