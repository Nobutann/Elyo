"use client";

import { useEffect, useState, type FormEvent } from "react";
import { isQuoteChange, listQuotes, recordQuote, saveQuoteRevision, updatePendingQuote } from "@/lib/quote-store";
import { comparableCost, formatQuoteMoney, isCompleteQuote, quoteComparisonMonths, validateQuote, type Quote, type QuoteDraft } from "@/lib/quotes";
import { simulationReportUrl } from "@/lib/report";
import type { SavedSimulation } from "@/lib/storage";

const initial: QuoteDraft = { provider: "", installation: "", monthlyFixed: "", scope: "" };
const inputClass = "rounded-lg border border-mist/25 bg-ink px-3 py-2 text-mist outline-none focus:ring-2 focus:ring-brand-orange";
const actionClass = "rounded-lg border border-brand-purple px-3 py-2 text-sm font-bold text-brand-purple hover:bg-brand-purple/15 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-orange";

function cost(value: number | null): string {
  return value === null ? "Pendente" : formatQuoteMoney(value);
}

export default function QuotePanel({ saved, points }: { saved: SavedSimulation; points: number }) {
  const [quotes, setQuotes] = useState<Quote[]>([]);
  const [draft, setDraft] = useState(initial);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [revision, setRevision] = useState<SavedSimulation | null>(null);

  useEffect(() => {
    function refresh() {
      try {
        setQuotes(listQuotes(window.localStorage, saved.id));
      } catch {
        setError("O navegador não permitiu acessar as propostas registradas.");
      }
    }
    function handleStorage(event: StorageEvent) {
      if (isQuoteChange(event.key, saved.id)) refresh();
    }

    refresh();
    window.addEventListener("storage", handleStorage);
    return () => window.removeEventListener("storage", handleStorage);
  }, [saved.id]);

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    setNotice("");
    setRevision(null);
    const parsed = validateQuote(draft);
    if ("error" in parsed) {
      setError(parsed.error);
      return;
    }
    try {
      if (editingId) updatePendingQuote(window.localStorage, saved.id, editingId, parsed.value);
      else recordQuote(window.localStorage, saved.id, parsed.value);
      setQuotes(listQuotes(window.localStorage, saved.id));
      setDraft(initial);
      setNotice(editingId ? "Proposta atualizada nesta ficha." : "Proposta registrada nesta ficha.");
      setEditingId(null);
    } catch {
      setError("O navegador não conseguiu salvar a proposta.");
    }
  }

  function editPending(quote: Quote) {
    setEditingId(quote.id);
    setDraft({
      provider: quote.provider,
      installation: quote.installationCost === null ? "" : String(quote.installationCost),
      monthlyFixed: quote.monthlyFixedCost === null ? "" : String(quote.monthlyFixedCost),
      scope: quote.scope,
    });
    setError("");
    setNotice("");
    document.getElementById("quote-provider")?.focus();
  }

  function applyQuote(quoteId: string) {
    setError("");
    setNotice("");
    setRevision(null);
    try {
      const next = saveQuoteRevision(window.localStorage, saved.id, quoteId);
      setRevision(next);
      setNotice("Versão recalculada e salva.");
    } catch {
      setError("A revisão não pôde ser salva. Confira a versão e os valores da proposta.");
    }
  }

  return (
    <section aria-labelledby="quotes-title" className="mt-8 rounded-2xl border border-mist/20 bg-ink/75 p-6 print:hidden sm:p-8">
      <h2 id="quotes-title" className="text-lg font-bold text-brand-purple">Propostas para {points} pontos</h2>
      <p className="mt-2 text-sm text-mist/80">
        Registre propostas com o mesmo escopo da ficha. Deixe valores desconhecidos em branco e use zero quando um custo estiver confirmado como inexistente.
      </p>
      <form onSubmit={handleSubmit} className="mt-5 grid gap-4">
        <label className="flex flex-col gap-1.5 text-sm font-medium">
          Fornecedor
          <input
            id="quote-provider" required value={draft.provider} className={inputClass}
            onChange={(event) => setDraft({ ...draft, provider: event.target.value })}
          />
        </label>
        <div className="grid gap-4 sm:grid-cols-2">
          <label className="flex flex-col gap-1.5 text-sm font-medium">
            Valor de implantação (R$)
            <input
              inputMode="decimal" value={draft.installation} className={inputClass}
              onChange={(event) => setDraft({ ...draft, installation: event.target.value })}
            />
          </label>
          <div className="flex flex-col gap-1.5 text-sm">
            <label htmlFor="quote-monthly" className="font-medium">Custos fixos mensais da alternativa (R$)</label>
            <input
              id="quote-monthly" aria-describedby="quote-monthly-hint" inputMode="decimal" value={draft.monthlyFixed} className={inputClass}
              onChange={(event) => setDraft({ ...draft, monthlyFixed: event.target.value })}
            />
            <p id="quote-monthly-hint" className="text-xs text-mist/70">Inclua mensalidades, manutenção e demais fixos aplicáveis. Este total substitui os fixos estimados da escala.</p>
          </div>
        </div>
        <label className="flex flex-col gap-1.5 text-sm font-medium">
          Escopo, condições e exclusões (opcional)
          <textarea
            rows={3} value={draft.scope} className={inputClass}
            onChange={(event) => setDraft({ ...draft, scope: event.target.value })}
          />
        </label>
        <div className="flex flex-wrap items-center gap-3">
          <button type="submit" className="rounded-lg bg-brand-orange px-4 py-2 font-bold text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-purple">
            {editingId ? "Salvar valores da proposta" : "Registrar proposta"}
          </button>
          {editingId && (
            <button type="button" className={actionClass} onClick={() => { setDraft(initial); setEditingId(null); setError(""); }}>
              Cancelar edição
            </button>
          )}
        </div>
      </form>

      {quotes.length > 0 && (
        <>
          <p className="mt-6 text-sm text-mist/80">
            O custo em {quoteComparisonMonths} meses soma a implantação e os fixos informados. Energia e outros custos variáveis seguem as premissas da ficha.
          </p>
          <div className="mt-3 overflow-x-auto">
            <table className="w-full min-w-[38rem] border-collapse text-left text-sm">
              <caption className="sr-only">Comparação de propostas vinculadas a esta ficha</caption>
              <thead>
                <tr className="border-b border-mist/30">
                  <th scope="col" className="p-2">Fornecedor</th>
                  <th scope="col" className="p-2">Implantação</th>
                  <th scope="col" className="p-2">Fixos por mês</th>
                  <th scope="col" className="p-2">Custo em {quoteComparisonMonths} meses</th>
                  <th scope="col" className="p-2">Simulação</th>
                </tr>
              </thead>
              <tbody>
                {quotes.map((quote) => {
                  const complete = isCompleteQuote(quote);
                  return (
                    <tr key={quote.id} className="border-b border-mist/20 align-top">
                      <th scope="row" className="max-w-64 break-words p-2">
                        {quote.provider}
                        {quote.scope && <p className="mt-1 whitespace-pre-wrap font-normal text-mist/80">{quote.scope}</p>}
                      </th>
                      <td className="p-2">{cost(quote.installationCost)}</td>
                      <td className="p-2">{cost(quote.monthlyFixedCost)}</td>
                      <td className="p-2 font-bold">{cost(complete ? comparableCost(quote) : null)}</td>
                      <td className="p-2">
                        {complete ? (
                          <button type="button" onClick={() => applyQuote(quote.id)} className={actionClass}>
                            Recalcular e salvar
                          </button>
                        ) : (
                          <button type="button" onClick={() => editPending(quote)} className={actionClass}>
                            Completar valores
                          </button>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </>
      )}
      {error && <p role="alert" className="mt-3 text-sm text-red-300">{error}</p>}
      <div role="status" className="text-sm text-emerald-300 empty:hidden">
        {notice && <p className="mt-3">{notice}</p>}
        {revision && (
          <a className="mt-2 inline-block font-bold text-brand-purple underline" href={simulationReportUrl(revision.id)}>
            Abrir ficha recalculada
          </a>
        )}
      </div>
    </section>
  );
}
