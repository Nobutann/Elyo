import type { NextStep } from "@/lib/passport";

const decisions: NextStep[] = ["advance", "request_data", "inspect", "discard"];

export const MAX_REASON_LENGTH = 500;

export type DecisionInput = {
  operatorId: string;
  accessKey: string;
  establishmentId: string;
  decision: NextStep;
  reason: string;
};

export function parseDecision(body: unknown): DecisionInput | null {
  if (typeof body !== "object" || body === null) return null;
  const input = body as Record<string, unknown>;
  const text = (key: string) => (typeof input[key] === "string" ? (input[key] as string).trim() : "");

  const operatorId = text("operatorId");
  const accessKey = text("accessKey");
  const establishmentId = text("establishmentId");
  const reason = text("reason");
  const decision = text("decision") as NextStep;

  if (!operatorId || !accessKey || !establishmentId) return null;
  if (!reason || reason.length > MAX_REASON_LENGTH) return null;
  if (!decisions.includes(decision)) return null;
  return { operatorId, accessKey, establishmentId, decision, reason };
}
