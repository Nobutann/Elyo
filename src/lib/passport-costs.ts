import { parseNumberField } from "@/lib/form";

export const costStages = [
  "prospecting",
  "collection",
  "analysis",
  "engineer_review",
  "travel",
  "paid_data",
] as const;

export type CostStage = (typeof costStages)[number];

export type CostEntry = {
  stage: CostStage;
  minutes: number | null;
  amount: number | null;
};

export type CostResult =
  | { ok: true; value: CostEntry }
  | { ok: false; error: string };

export function parseCostEntry(body: unknown): CostResult {
  const invalid: CostResult = {
    ok: false,
    error: "Escolha a etapa e informe o tempo em minutos inteiros, o custo em R$ ou os dois.",
  };
  if (typeof body !== "object" || body === null) return invalid;
  const input = body as Record<string, unknown>;
  const text = (key: string) =>
    typeof input[key] === "string" ? (input[key] as string) : "";

  const stage = text("stage");
  if (!(costStages as readonly string[]).includes(stage)) return invalid;

  const minutes = parseNumberField(text("minutes"));
  const amount = parseNumberField(text("amount"));
  if (minutes.status === "invalid" || amount.status === "invalid") return invalid;
  if (minutes.status === "ok" && (minutes.value < 0 || !Number.isInteger(minutes.value))) {
    return invalid;
  }
  if (amount.status === "ok" && amount.value < 0) return invalid;
  if (minutes.status === "empty" && amount.status === "empty") return invalid;

  return {
    ok: true,
    value: {
      stage: stage as CostStage,
      minutes: minutes.status === "ok" ? minutes.value : null,
      amount: amount.status === "ok" ? amount.value : null,
    },
  };
}

export function totalCosts(
  entries: { minutes: number | null; amount: number | null }[],
): { minutes: number; amount: number } {
  return entries.reduce<{ minutes: number; amount: number }>(
    (total, entry) => ({
      minutes: total.minutes + (entry.minutes ?? 0),
      amount: Math.round((total.amount + (entry.amount ?? 0)) * 100) / 100,
    }),
    { minutes: 0, amount: 0 },
  );
}
