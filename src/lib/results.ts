import type { Flag } from "./calc";

const brl = new Intl.NumberFormat("pt-BR", {
  style: "currency",
  currency: "BRL",
  maximumFractionDigits: 0,
});

export function formatBRL(value: number): string {
  const text = brl.format(Math.abs(value)).replace(/\u00a0/g, " ");
  return value < 0 ? `-${text}` : text;
}

export function formatMonths(months: number | null): string {
  if (months === null) return "sem retorno";
  return `${months.toFixed(1).replace(".", ",")} meses`;
}

const flagLabels: Record<Flag, string> = {
  over_budget: "Fora do orçamento",
  not_enough_spots: "Vagas insuficientes",
  no_finite_target: "Nenhuma meta de vendas recupera o investimento",
  no_payback: "Sem retorno",
  over_target: "Fora da meta de retorno",
  needs_demand_measurement: "Precisa medir demanda",
  needs_electrical_check: "Precisa confirmar capacidade elétrica",
};

export function flagLabel(flag: Flag): string {
  return flagLabels[flag];
}