export const decisionLabels = {
  advance: "Avançou",
  discard: "Descartou",
};

export type Outcome = {
  establishmentId: string;
  operator: string;
  decision: keyof typeof decisionLabels;
  reason: string;
};

export function parseOutcome(body: unknown): Outcome | null {
  if (typeof body !== "object" || body === null) return null;
  const input = body as Record<string, unknown>;
  const text = (key: string) => {
    const value = input[key];
    return typeof value === "string" ? value.trim() : "";
  };

  const establishmentId = text("establishmentId");
  const operator = text("operator");
  const reason = text("reason");
  const decision = text("decision");

  if (!establishmentId || !operator || !reason) return null;
  if (decision !== "advance" && decision !== "discard") return null;

  return { establishmentId, operator, decision, reason };
}