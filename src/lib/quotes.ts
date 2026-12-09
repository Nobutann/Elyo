import { parseNumberField } from "./form";

export const quoteComparisonMonths = 36;

const currency = new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL" });

export function formatQuoteMoney(value: number): string {
  return currency.format(value);
}

export type QuoteDraft = {
  provider: string;
  installation: string;
  monthlyFixed: string;
  scope: string;
};

export type QuoteTerms = {
  provider: string;
  installationCost: number | null;
  monthlyFixedCost: number | null;
  scope: string;
};

export type Quote = QuoteTerms & {
  id: string;
  simulationId: string;
  points: number;
  createdAt: string;
};

export type AppliedQuote = Quote & {
  installationCost: number;
  monthlyFixedCost: number;
};

function parseMoney(raw: string) {
  const text = raw.trim();
  const normalized = /^\d{1,3}(\.\d{3})+$/.test(text) ? text.replace(/\./g, "") : text;
  return parseNumberField(normalized);
}

function validMoney(value: number): boolean {
  const cents = Math.round(value * 100);
  return value >= 0 && Number.isSafeInteger(cents) && cents / 100 === value;
}

export function validateQuote(draft: QuoteDraft): { value: QuoteTerms } | { error: string } {
  const provider = draft.provider.trim();
  if (!provider) return { error: "Informe o fornecedor da proposta." };
  const installation = parseMoney(draft.installation);
  const monthly = parseMoney(draft.monthlyFixed);
  if (installation.status === "invalid" || (installation.status === "ok" && !validMoney(installation.value))) {
    return { error: "Informe um valor de implantação em reais com até duas casas decimais." };
  }
  if (monthly.status === "invalid" || (monthly.status === "ok" && !validMoney(monthly.value))) {
    return { error: "Informe um custo fixo mensal em reais com até duas casas decimais." };
  }
  return {
    value: {
      provider,
      installationCost: installation.status === "ok" ? installation.value : null,
      monthlyFixedCost: monthly.status === "ok" ? monthly.value : null,
      scope: draft.scope.trim(),
    },
  };
}

export function isCompleteQuote(quote: Quote): quote is AppliedQuote {
  return quote.installationCost !== null && quote.monthlyFixedCost !== null;
}

export function comparableCost(quote: AppliedQuote): number {
  return quote.installationCost + quote.monthlyFixedCost * quoteComparisonMonths;
}

export function isStoredQuote(raw: unknown): raw is Quote {
  if (typeof raw !== "object" || raw === null) return false;
  const quote = raw as Partial<Quote>;
  return typeof quote.id === "string" && typeof quote.simulationId === "string" &&
    typeof quote.points === "number" && Number.isInteger(quote.points) && quote.points > 0 &&
    typeof quote.createdAt === "string" && Number.isFinite(Date.parse(quote.createdAt)) &&
    typeof quote.provider === "string" && quote.provider.trim() !== "" && typeof quote.scope === "string" &&
    (quote.installationCost === null || (typeof quote.installationCost === "number" && validMoney(quote.installationCost))) &&
    (quote.monthlyFixedCost === null || (typeof quote.monthlyFixedCost === "number" && validMoney(quote.monthlyFixedCost)));
}
