export const outcomeStatusLabels = {
  negotiating: "Em negociação",
  agreement_closed: "Acordo fechado",
  installed: "Ponto instalado",
  not_closed: "Não fechou",
};

export type OutcomeStatus = keyof typeof outcomeStatusLabels;

export type Outcome = {
  establishmentId: string;
  operatorId: string;
  status: OutcomeStatus;
  reason: string | null;
};

export function parseOutcome(body: unknown): Outcome | null {
  if (typeof body !== "object" || body === null) return null;
  const input = body as Record<string, unknown>;
  const text = (key: string) => (typeof input[key] === "string" ? (input[key] as string).trim() : "");

  const establishmentId = text("establishmentId");
  const operatorId = text("operatorId");
  const status = text("status");
  const reason = text("reason");

  if (!establishmentId || !operatorId) return null;
  if (!Object.hasOwn(outcomeStatusLabels, status)) return null;
  if (reason.length > 500) return null;
  if (status === "not_closed" && !reason) return null;

  return { establishmentId, operatorId, status: status as OutcomeStatus, reason: reason || null };
}
