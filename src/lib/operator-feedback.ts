import { createSimulationStore, type KeyValueStorage } from "./storage";

export const operatorDecisions = {
  site_visit: "Solicita vistoria",
  more_information: "Solicita dados adicionais",
  configuration_change: "Solicita ajuste de configuração",
  out_of_profile: "Fora do perfil",
};

export type OperatorDecision = keyof typeof operatorDecisions;

export type OperatorFeedback = {
  id: string;
  simulationId: string;
  createdAt: string;
  decision: OperatorDecision;
  reason: string;
  operator: string;
};

type FeedbackStorage = KeyValueStorage & Pick<Storage, "key" | "length">;
const prefix = "elyo:operator-feedback:";

function isDecision(value: unknown): value is OperatorDecision {
  return typeof value === "string" && Object.hasOwn(operatorDecisions, value);
}

function readFeedback(raw: string | null): OperatorFeedback | null {
  try {
    const entry: Partial<OperatorFeedback> | null = JSON.parse(raw ?? "null");
    if (entry && typeof entry.id === "string" && typeof entry.simulationId === "string" &&
        typeof entry.createdAt === "string" && Number.isFinite(Date.parse(entry.createdAt)) &&
        isDecision(entry.decision) && typeof entry.reason === "string" && typeof entry.operator === "string") {
      return {
        id: entry.id,
        simulationId: entry.simulationId,
        createdAt: entry.createdAt,
        decision: entry.decision,
        reason: entry.reason,
        operator: entry.operator,
      };
    }
  } catch {
    return null;
  }
  return null;
}

export function listOperatorFeedback(storage: FeedbackStorage): OperatorFeedback[] {
  const entries: OperatorFeedback[] = [];
  for (let index = 0; index < storage.length; index += 1) {
    const key = storage.key(index);
    if (!key?.startsWith(prefix)) continue;
    const entry = readFeedback(storage.getItem(key));
    if (entry) entries.push(entry);
  }
  return entries.sort((a, b) => b.createdAt.localeCompare(a.createdAt) || b.id.localeCompare(a.id));
}

export function isOperatorFeedbackKey(key: string | null): boolean {
  return key === null || key.startsWith(prefix);
}

export function recordOperatorFeedback(
  storage: KeyValueStorage,
  simulationId: string,
  draft: { decision: string; reason: string; operator: string },
): OperatorFeedback {
  const reason = draft.reason.trim();
  if (!isDecision(draft.decision) || !reason) {
    throw new Error("Informe a decisão do operador e o motivo.");
  }
  if (!createSimulationStore(storage).get(simulationId)) {
    throw new Error("A versão da simulação não está disponível no histórico.");
  }

  const entry = {
    id: crypto.randomUUID(),
    simulationId,
    createdAt: new Date().toISOString(),
    decision: draft.decision,
    reason,
    operator: draft.operator.trim(),
  };
  // Cada resposta tem uma chave própria para preservar registros simultâneos em abas diferentes.
  storage.setItem(`${prefix}${entry.id}`, JSON.stringify(entry));
  return entry;
}
