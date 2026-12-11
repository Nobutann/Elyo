"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useState } from "react";
import {
  buildComparisonRows,
  MAX_COMPARED,
  MIN_COMPARED,
  suggestSites,
  summarizeCriteria,
} from "@/lib/comparison";
import { applyOperatorCriteria, type OperatorCriteria } from "@/lib/operator-criteria";
import { listSavedOperators, operatorStorageKey, readSavedOperator } from "@/lib/operator-storage";
import {
  recommendNextStep,
  type DataPoint,
  type NextStep,
  type Passport,
} from "@/lib/passport";
import {
  dimensionLabels,
  fieldLabels,
  formatPointValue,
  formatReasons,
  formatStatusCounts,
  nextStepLabels,
  statusLabels,
} from "@/lib/passport-labels";
import { countStatuses } from "@/lib/passport-summary";

type Site = { id: string; label: string; passport: Passport };
type Preview = { id: string; letter: string; title: string; passport: Passport };
type OperatorOption = { id: string; name: string };
type Contact = { name: string; role: string | null; phone: string | null; email: string | null };
type Decision = {
  decision: NextStep;
  reason: string;
  accessToken: string | null;
  contact?: Contact | null;
};

const decisionOrder: NextStep[] = ["advance", "request_data", "inspect", "discard"];

const controlClass =
  "rounded-lg border border-mist/25 bg-ink px-3 py-2 text-mist outline-none focus:ring-2 focus:ring-brand-orange";

const cellClass = "border-t border-mist/15 p-3 align-top";

function Cell({ point }: { point: DataPoint | null }) {
  const status = statusLabels[point?.status ?? "unknown"];
  return (
    <td className={cellClass}>
      <span className="block font-bold">{formatPointValue(point?.value ?? null)}</span>
      <span className="block text-xs text-mist/60">
        <span aria-hidden="true">{status.symbol} </span>
        {status.text}
      </span>
      {point?.source && (
        <span className="block text-xs text-mist/60">Fonte: {point.source}</span>
      )}
    </td>
  );
}

function DecisionPanel({
  site,
  decision,
  canDecide,
  onDecide,
}: {
  site: Site;
  decision: Decision | undefined;
  canDecide: boolean;
  onDecide: (siteId: string, decision: NextStep, reason: string) => Promise<string | null>;
}) {
  const [reason, setReason] = useState("");
  const [message, setMessage] = useState("");
  const [sending, setSending] = useState(false);
  const reasonId = `reason-${site.id}`;

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const submitter = (e.nativeEvent as SubmitEvent).submitter as HTMLButtonElement | null;
    const chosen = submitter?.value as NextStep | undefined;
    if (!chosen) return;
    if (!reason.trim()) {
      setMessage("Informe o motivo da decisão.");
      return;
    }
    setSending(true);
    const error = await onDecide(site.id, chosen, reason);
    setSending(false);
    setMessage(error ?? "");
    if (!error) setReason("");
  }

  return (
    <section
      aria-labelledby={`decision-${site.id}`}
      className="rounded-2xl border border-mist/15 bg-ink/70 p-6"
    >
      <h3 id={`decision-${site.id}`} className="font-bold text-brand-orange">
        {site.label}
      </h3>

      {decision && (
        <div className="mt-2 text-sm">
          <p>
            Decisão registrada: <strong>{nextStepLabels[decision.decision].title}</strong> · {decision.reason}
          </p>
          {decision.decision === "advance" && decision.accessToken && (
            <div role="status" className="mt-3 rounded-lg border border-brand-orange/60 p-4">
              <p className="font-bold">
                Oportunidade aceita. O Passaporte completo e o contato do decisor foram liberados.
              </p>
              <Link
                href={`/passaporte/${site.id}?token=${encodeURIComponent(decision.accessToken)}`}
                className="mt-2 inline-flex font-medium text-brand-purple underline"
              >
                Abrir o Passaporte completo
              </Link>
              {decision.contact && (
                <dl className="mt-3 grid gap-2 sm:grid-cols-2">
                  {[
                    ["Nome", decision.contact.name],
                    ["Cargo", decision.contact.role],
                    ["Telefone", decision.contact.phone],
                    ["E-mail", decision.contact.email],
                  ].map(([label, value]) => (
                    <div key={label}>
                      <dt className="text-mist/70">{label}</dt>
                      <dd className="font-bold">{value ?? "Não informado"}</dd>
                    </div>
                  ))}
                </dl>
              )}
            </div>
          )}
        </div>
      )}

      {canDecide ? (
        <form onSubmit={handleSubmit} noValidate className="mt-4 flex flex-col gap-3">
          <label htmlFor={reasonId} className="text-sm font-medium">
            Motivo da decisão
          </label>
          <textarea
            id={reasonId}
            value={reason}
            onChange={(e) => {
              setReason(e.target.value);
              setMessage("");
            }}
            rows={2}
            maxLength={500}
            className={controlClass}
          />
          <div className="flex flex-wrap gap-2">
            {decisionOrder.map((option) => (
              <button
                key={option}
                type="submit"
                value={option}
                disabled={sending}
                className={
                  option === "advance"
                    ? "rounded-lg bg-brand-orange px-4 py-2 font-bold text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-purple"
                    : "rounded-lg border border-brand-purple px-4 py-2 font-bold text-brand-purple hover:bg-brand-purple/15 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-orange"
                }
              >
                {nextStepLabels[option].title}
              </button>
            ))}
          </div>
          <p role="status" className="text-sm text-red-300">{message}</p>
        </form>
      ) : (
        <p className="mt-3 text-sm text-mist/70">
          Para registrar decisões, use o navegador em que a ficha deste operador foi salva.
        </p>
      )}
    </section>
  );
}

export default function Comparison({ operatorId }: { operatorId?: string }) {
  const router = useRouter();
  const [operators, setOperators] = useState<OperatorOption[] | null>(null);
  const [sites, setSites] = useState<Site[] | null>(null);
  const [failed, setFailed] = useState(false);
  const [initialOperator] = useState(operatorId);
  const [selectedOperator, setSelectedOperator] = useState(operatorId ?? "");
  const [criteria, setCriteria] = useState<OperatorCriteria | null>(null);
  const [accessKey, setAccessKey] = useState<string | null>(null);
  const [suggested, setSuggested] = useState<string[]>([]);
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [decisions, setDecisions] = useState<Record<string, Decision>>({});
  const [expanded, setExpanded] = useState<(keyof Passport)[]>([]);

  const loadOperator = useCallback(async (id: string, available: Site[]) => {
    const response = await fetch(`/api/operators/${id}`);
    if (!response.ok) {
      setFailed(true);
      return;
    }
    const { operator } = await response.json();
    const key = readSavedOperator(localStorage.getItem(operatorStorageKey(id)))?.accessKey ?? null;
    setOperators((current) =>
      current && !current.some((item) => item.id === id)
        ? [...current, { id, name: operator.name }]
        : current,
    );
    const suggestion = suggestSites(available, operator.criteria);
    setCriteria(operator.criteria);
    setSuggested(suggestion);
    setSelectedIds(suggestion);
    setAccessKey(key);
    setDecisions({});
    if (!key) return;

    const saved = await fetch(`/api/operators/${id}/decisions`, {
      headers: { "x-operator-key": key },
    });
    if (!saved.ok) return;
    const body = await saved.json();
    const latest: Record<string, Decision> = {};
    for (const item of body.decisions) {
      latest[item.establishment_id] ??= {
        decision: item.decision,
        reason: item.reason,
        accessToken: item.access_token,
      };
    }
    setDecisions(latest);
  }, []);

  useEffect(() => {
    fetch("/api/establishments")
      .then(async (sitesResponse) => {
        if (!sitesResponse.ok) throw new Error();
        const sitesBody = await sitesResponse.json();
        const saved = listSavedOperators(Object.keys(localStorage), (key) => localStorage.getItem(key));
        const loaded: Site[] = sitesBody.establishments.map((item: Preview) => ({
          id: item.id,
          label: `Local ${item.letter} · ${item.title}`,
          passport: item.passport,
        }));
        setOperators(saved.map(({ id, name }) => ({ id, name })));
        setSites(loaded);
        if (initialOperator) await loadOperator(initialOperator, loaded);
      })
      .catch(() => setFailed(true));
  }, [initialOperator, loadOperator]);

  function chooseOperator(id: string) {
    setSelectedOperator(id);
    router.replace(id ? `/comparativo?operador=${id}` : "/comparativo");
    if (!id) {
      setCriteria(null);
      setSelectedIds([]);
      return;
    }
    if (sites) void loadOperator(id, sites);
  }

  function toggleSite(id: string) {
    setSelectedIds((ids) => (ids.includes(id) ? ids.filter((other) => other !== id) : [...ids, id]));
  }

  function toggleDimension(dimension: keyof Passport) {
    setExpanded((open) =>
      open.includes(dimension) ? open.filter((item) => item !== dimension) : [...open, dimension],
    );
  }

  async function decide(siteId: string, decision: NextStep, reason: string): Promise<string | null> {
    if (!accessKey) return "Chave do operador não encontrada neste navegador.";
    try {
      const response = await fetch("/api/decisions", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          operatorId: selectedOperator,
          accessKey,
          establishmentId: siteId,
          decision,
          reason,
        }),
      });
      if (!response.ok) throw new Error();
      const body = await response.json();
      setDecisions((current) => ({
        ...current,
        [siteId]: {
          decision,
          reason: reason.trim(),
          accessToken: body.accessToken ?? null,
          contact: body.contact ?? null,
        },
      }));
      return null;
    } catch {
      return "Não foi possível registrar a decisão.";
    }
  }

  const selected = (sites ?? [])
    .filter((site) => selectedIds.includes(site.id))
    .map((site) => ({
      ...site,
      passport: criteria ? applyOperatorCriteria(site.passport, criteria) : site.passport,
    }));
  const rows = buildComparisonRows(selected.map((site) => site.passport));
  const dimensions = Object.keys(dimensionLabels) as (keyof Passport)[];

  return (
    <main className="mx-auto max-w-5xl px-6 pb-16">
      <h1 className="text-3xl font-bold md:text-4xl">Comparativo de locais</h1>
      <p className="mt-2 text-sm text-mist/70">
        Triagem preliminar. Não substitui vistoria, laudo, ART nem aprovação da
        distribuidora.
      </p>
      <p className="mt-2 text-mist/80">
        Prévia anônima e grátis. Nome, endereço e contato do local são liberados
        quando você decide avançar.
      </p>

      {failed && (
        <p role="alert" className="mt-6 text-red-300">
          Não foi possível carregar o comparativo.
        </p>
      )}
      {!failed && (operators === null || sites === null) && (
        <p role="status" className="mt-6">Carregando...</p>
      )}

      {operators && sites && (
        <>
          <section aria-labelledby="criteria-title" className="mt-6 rounded-2xl border border-mist/15 bg-ink/70 p-6">
            <h2 id="criteria-title" className="sr-only">Critérios do operador</h2>
            <div className="flex flex-col gap-1.5">
              <label htmlFor="operator" className="font-bold text-brand-purple">
                Critérios de:
              </label>
              <p id="operator-hint" className="text-xs text-mist/60">
                A lista mostra os operadores cuja ficha foi salva neste navegador.
              </p>
              <select
                id="operator"
                aria-describedby="operator-hint"
                value={selectedOperator}
                onChange={(e) => chooseOperator(e.target.value)}
                className={`${controlClass} max-w-md`}
              >
                <option value="">Escolha o operador</option>
                {operators.map((operator) => (
                  <option key={operator.id} value={operator.id}>{operator.name}</option>
                ))}
              </select>
            </div>
            {criteria ? (
              <ul className="mt-3 flex flex-wrap gap-2 text-sm">
                {summarizeCriteria(criteria).map((line) => (
                  <li key={line} className="rounded border border-mist/30 px-2 py-0.5">{line}</li>
                ))}
              </ul>
            ) : (
              <p className="mt-3 text-sm text-mist/70">
                Escolha um operador para ver os locais sugeridos ou{" "}
                <Link href="/criterios" className="text-brand-purple underline">cadastre seus critérios</Link>.
              </p>
            )}
          </section>

          {criteria && (
            <fieldset className="mt-6 rounded-2xl border border-mist/15 p-6">
              <legend className="px-2 text-lg font-bold text-brand-orange">
                Locais no comparativo ({MIN_COMPARED} a {MAX_COMPARED})
              </legend>
              <p className="text-sm text-mist/80">
                {suggested.length === 0
                  ? "Nenhum local compatível com estes critérios no momento."
                  : `A Elyo sugeriu ${suggested.length} ${suggested.length === 1 ? "local compatível" : "locais compatíveis"}. Você pode trocar.`}
              </p>
              <div className="mt-3 flex flex-col gap-1">
                {sites.map((site) => (
                  <label key={site.id} className="flex items-center gap-3">
                    <input
                      type="checkbox"
                      checked={selectedIds.includes(site.id)}
                      disabled={!selectedIds.includes(site.id) && selectedIds.length >= MAX_COMPARED}
                      onChange={() => toggleSite(site.id)}
                      className="h-4 w-4 accent-brand-orange"
                    />
                    {site.label}
                    {suggested.includes(site.id) && (
                      <span className="text-xs text-brand-purple">sugerido</span>
                    )}
                  </label>
                ))}
              </div>
            </fieldset>
          )}

          {criteria && selected.length > 0 && (
            <>
              <div className="mt-6 overflow-x-auto">
                <table className="w-full min-w-[40rem] text-left text-sm">
                  <caption className="sr-only">Comparação dos locais escolhidos por dimensão</caption>
                  <thead>
                    <tr>
                      <th scope="col" className="p-3">Dimensão</th>
                      {selected.map((site) => (
                        <th key={site.id} scope="col" className="p-3">{site.label}</th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    <tr>
                      <th scope="row" className={`${cellClass} text-brand-orange`}>Próximo passo</th>
                      {selected.map((site) => {
                        const { step, reasons } = recommendNextStep(site.passport);
                        return (
                          <td key={site.id} className={cellClass}>
                            <span className="block font-bold text-brand-orange">{nextStepLabels[step].title}</span>
                            <span className="block text-xs text-mist/70">{formatReasons(reasons)}</span>
                          </td>
                        );
                      })}
                    </tr>
                    {dimensions.map((dimension) => {
                      const open = expanded.includes(dimension);
                      return [
                        <tr key={dimension}>
                          <th scope="row" className={cellClass}>
                            <button
                              type="button"
                              aria-expanded={open}
                              onClick={() => toggleDimension(dimension)}
                              className="text-left font-bold text-brand-purple hover:underline"
                            >
                              <span aria-hidden="true">{open ? "▾ " : "▸ "}</span>
                              {dimensionLabels[dimension]}
                            </button>
                          </th>
                          {selected.map((site) => (
                            <td key={site.id} className={cellClass}>
                              {formatStatusCounts(countStatuses(site.passport[dimension]))}
                            </td>
                          ))}
                        </tr>,
                        ...(open
                          ? rows
                              .filter((row) => row.dimension === dimension)
                              .map((row) => (
                                <tr key={`${dimension}-${row.field}`}>
                                  <th scope="row" className={`${cellClass} pl-8 font-medium`}>
                                    {fieldLabels(row.field)}
                                  </th>
                                  {row.points.map((point, index) => (
                                    <Cell key={selected[index].id} point={point} />
                                  ))}
                                </tr>
                              ))
                          : []),
                      ];
                    })}
                  </tbody>
                </table>
              </div>

              <section aria-labelledby="decisions-title" className="mt-8">
                <h2 id="decisions-title" className="text-lg font-bold text-brand-orange">
                  Sua decisão por local
                </h2>
                <div className="mt-4 grid gap-4 md:grid-cols-2">
                  {selected.map((site) => (
                    <DecisionPanel
                      key={site.id}
                      site={site}
                      decision={decisions[site.id]}
                      canDecide={accessKey !== null}
                      onDecide={decide}
                    />
                  ))}
                </div>
              </section>
            </>
          )}
        </>
      )}
    </main>
  );
}
