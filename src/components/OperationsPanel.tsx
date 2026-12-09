"use client";

import { useEffect, useRef, useState, type ChangeEvent, type FormEvent } from "react";
import { isOperatingMonthChange, readOperatingMonths, saveOperatingMonth, type OperatingMonth } from "@/lib/operation-store";
import { actualAvailability, actualBalance, operatingBaseline, operationFields, remainingCapital, validateMonthlyDraft, type MonthlyDraft, type OperationField } from "@/lib/operations";
import { importSessions, sessionColumns, type SessionImport } from "@/lib/session-import";
import type { SavedSimulation } from "@/lib/storage";

const fields = Object.keys(operationFields) as OperationField[];
const fieldClass = "rounded-lg border border-mist/25 bg-ink px-3 py-2 text-mist outline-none focus:ring-2 focus:ring-brand-orange";
const currency = new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL" });
const percent = new Intl.NumberFormat("pt-BR", { style: "percent", maximumFractionDigits: 1 });
const number = new Intl.NumberFormat("pt-BR", { maximumFractionDigits: 2 });
const monthName = (month: string) => `${month.slice(5)}/${month.slice(0, 4)}`;
const cost = (value: number | null | undefined) => value == null ? "Pendente" : currency.format(value);
const template = `data:text/csv;charset=utf-8,${encodeURIComponent(sessionColumns.join(";") + "\n")}`;
const comparisonFields = ["sessions", "soldKwh", "receipts", "variableCosts", "fixedCosts"] as const;

function emptyDraft(): MonthlyDraft {
  return {
    month: "",
    periodClosed: false,
    sessions: "",
    soldKwh: "",
    receipts: "",
    variableCosts: "",
    fixedCosts: "",
    hoursOpen: "",
    hoursAvailable: "",
  };
}

function metric(value: number | null | undefined, isMoney: boolean) {
  if (value == null) return "—";
  return isMoney ? currency.format(value) : number.format(value);
}

function BalanceTrend({ months, expected, selected, onSelect }: {
  months: OperatingMonth[];
  expected?: number;
  selected?: string;
  onSelect: (month: string) => void;
}) {
  const points = months.slice(0, 12).reverse().map((month) => ({ month, balance: actualBalance(month) }));
  const values = [0, expected ?? 0, ...points.map(({ balance }) => balance ?? 0)];
  const minimum = Math.min(...values);
  const span = Math.max(...values) - minimum || 1;
  const position = (value: number) => ((value - minimum) / span) * 100;

  return (
    <section aria-labelledby="balance-trend-title" className="mt-5 rounded-xl border border-mist/20 p-4">
      <h3 id="balance-trend-title" className="font-bold">Saldo dos últimos meses registrados</h3>
      {expected !== undefined && <p className="mt-1 text-xs text-mist/80">Marca roxa · saldo projetado de {currency.format(expected)}</p>}
      <ul className="mt-3 space-y-1">
        {points.map(({ month, balance }) => (
          <li key={month.month}>
            <button
              type="button"
              aria-pressed={selected === month.month}
              onClick={() => onSelect(month.month)}
              className="grid w-full grid-cols-[4rem_minmax(0,1fr)_auto] items-center gap-2 rounded p-2 text-left hover:bg-mist/10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-orange aria-pressed:bg-mist/10"
            >
              <span className="text-xs">{monthName(month.month)}</span>
              <span aria-hidden="true" className="relative h-4 rounded bg-mist/10">
                <span className="absolute inset-y-0 w-px bg-mist/60" style={{ left: `${position(0)}%` }} />
                {balance !== null && (
                  <span
                    className={`absolute inset-y-1 rounded ${balance < 0 ? "bg-red-300" : "bg-brand-orange"}`}
                    style={{ left: `${position(Math.min(0, balance))}%`, width: `${Math.abs(position(balance) - position(0))}%` }}
                  />
                )}
                {expected !== undefined && (
                  <span className="absolute inset-y-0 w-0.5 bg-brand-purple" style={{ left: `${position(expected)}%` }} />
                )}
              </span>
              <span className="text-xs font-bold">{cost(balance)}{!month.periodClosed && " · parcial"}</span>
            </button>
          </li>
        ))}
      </ul>
    </section>
  );
}

export default function OperationsPanel({ saved, capex, blocked }: {
  saved: SavedSimulation;
  capex: number;
  blocked: boolean;
}) {
  const baseline = operatingBaseline(saved);
  const [months, setMonths] = useState<OperatingMonth[]>([]);
  const [selectedMonth, setSelectedMonth] = useState("");
  const [draft, setDraft] = useState(emptyDraft);
  const [imported, setImported] = useState<SessionImport | null>(null);
  const [knownRevision, setKnownRevision] = useState<string | null>(null);
  const [notice, setNotice] = useState("");
  const [error, setError] = useState("");
  const [importing, setImporting] = useState(false);
  const importSequence = useRef(0);

  useEffect(() => {
    function refresh() {
      try {
        setMonths(readOperatingMonths(window.localStorage, saved.id));
      } catch {
        setError("O navegador não permitiu acessar os meses registrados.");
      }
    }
    function handleStorage(event: StorageEvent) {
      if (isOperatingMonthChange(event.key, saved.id)) refresh();
    }

    refresh();
    window.addEventListener("storage", handleStorage);
    return () => window.removeEventListener("storage", handleStorage);
  }, [saved.id]);

  function loadDraft(selected: OperatingMonth | null) {
    const next = emptyDraft();
    if (selected) {
      next.month = selected.month;
      next.periodClosed = selected.periodClosed;
      for (const field of fields) next[field] = selected[field] === null ? "" : String(selected[field]);
    }
    importSequence.current += 1;
    setImporting(false);
    setDraft(next);
    setKnownRevision(selected?.revisionId ?? null);
    setImported(selected?.sessionImport ?? null);
    setNotice("");
    setError("");
  }

  function handleChange(field: OperationField | "month", value: string) {
    if (field === "month" || field === "sessions" || field === "soldKwh") {
      importSequence.current += 1;
      setImporting(false);
      setImported(null);
      if (field === "month" && imported) {
        setDraft((prev) => ({ ...prev, month: value, sessions: "", soldKwh: "" }));
        return;
      }
    }
    setDraft((prev) => ({ ...prev, [field]: value }));
  }

  async function handleImport(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) return;
    const request = ++importSequence.current;
    setImporting(true);
    setError("");
    setNotice("");
    try {
      const data = importSessions(await file.text(), file.name, draft.month);
      if (request !== importSequence.current) return;
      setImported(data);
      setDraft((prev) => ({ ...prev, sessions: String(data.sessions), soldKwh: String(data.soldKwh) }));
      setNotice("Sessões e energia importadas. Confira os valores do repasse na conciliação do mês.");
    } catch (error) {
      if (request === importSequence.current) {
        setError(error instanceof Error ? error.message : "O CSV não pôde ser lido.");
      }
    } finally {
      if (request === importSequence.current) setImporting(false);
    }
  }

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    setNotice("");
    const result = validateMonthlyDraft(draft);
    if ("error" in result) {
      setError(result.error);
      return;
    }
    try {
      const record = saveOperatingMonth(window.localStorage, saved.id, result.value, imported, knownRevision);
      setMonths(readOperatingMonths(window.localStorage, saved.id));
      setSelectedMonth(record.month);
      setKnownRevision(record.revisionId);
      setNotice("Mês salvo nesta ficha.");
    } catch (error) {
      setError(error instanceof Error ? error.message : "O mês não pôde ser salvo.");
    }
  }

  const selected = months.find((month) => month.month === selectedMonth) ?? months[0];
  const realized = selected ? actualBalance(selected) : null;
  const availability = selected ? actualAvailability(selected) : null;
  const remaining = blocked ? null : remainingCapital(capex, months);
  const projection = baseline.projection?.monthly;
  const comparisons = [
    ...comparisonFields.map((field) => ({
      label: operationFields[field],
      expected: projection?.[field],
      actual: selected?.[field],
      money: field !== "sessions" && field !== "soldKwh",
    })),
    { label: "Saldo mensal (R$)", expected: baseline.projection?.monthlyBalance, actual: realized, money: true },
  ];

  return (
    <section aria-labelledby="operations-title" className="mt-8 rounded-2xl border border-mist/20 bg-ink/75 p-6 print:hidden sm:p-8">
      <h2 id="operations-title" className="text-lg font-bold text-brand-purple">Acompanhamento pós-instalação</h2>
      <p className="mt-2 text-sm text-mist/80">A comparação usa a projeção de 30% de adesão desta ficha. Os registros ficam neste navegador.</p>
      {baseline.reconstructed && <p className="mt-2 text-sm text-mist/80">Detalhes da projeção reconstruídos com as premissas salvas desta versão.</p>}
      {!baseline.projection && <p className="mt-2 text-sm text-mist/80">Esta ficha tem a projeção financeira pendente. Você ainda pode registrar o realizado.</p>}

      {selected && (
        <div className="mt-5 flex flex-wrap items-end gap-3">
          <label className="flex flex-col gap-1.5 text-sm font-medium">
            Mês acompanhado
            <select className={fieldClass} value={selected.month} onChange={(event) => setSelectedMonth(event.target.value)}>
              {months.map((month) => <option key={month.month} value={month.month}>{monthName(month.month)}</option>)}
            </select>
          </label>
          <button type="button" onClick={() => loadDraft(selected)} className="rounded-lg border border-brand-purple px-3 py-2 text-sm font-bold text-brand-purple">
            Editar mês selecionado
          </button>
        </div>
      )}
      <dl className="mt-5 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <div className="rounded-xl border border-mist/20 p-3"><dt className="text-sm">Saldo projetado</dt><dd className="mt-1 font-bold">{cost(baseline.projection?.monthlyBalance)}</dd></div>
        <div className="rounded-xl border border-mist/20 p-3"><dt className="text-sm">Saldo realizado</dt><dd className="mt-1 font-bold">{cost(realized)}</dd></div>
        <div className="rounded-xl border border-mist/20 p-3"><dt className="text-sm">Disponibilidade</dt><dd className="mt-1 font-bold">{availability === null ? "Pendente" : percent.format(availability)}</dd></div>
        <div className="rounded-xl border border-mist/20 p-3"><dt className="text-sm">Capital a recuperar</dt><dd className="mt-1 font-bold">{cost(remaining)}</dd></div>
      </dl>
      {remaining !== null && <p className="mt-2 text-xs text-mist/70">Base de {currency.format(capex)} da ficha. O acumulado considera os meses encerrados com saldo disponível.</p>}
      {months.length > 1 && (
        <BalanceTrend months={months} expected={baseline.projection?.monthlyBalance} selected={selected?.month} onSelect={setSelectedMonth} />
      )}
      {selected && (
        <>
          <p className="mt-4 text-sm text-mist/80">
            {selected.periodClosed ? "Mês encerrado." : "Mês em aberto. Os valores registrados são parciais."}
            {realized === null && " O saldo realizado depende dos recebimentos e dos dois grupos de custos."}
          </p>
          <div className="mt-3 overflow-x-auto">
            <table className="w-full border-collapse text-left text-sm">
              <caption className="sr-only">Previsto e realizado para {monthName(selected.month)}</caption>
              <thead>
                <tr className="border-b border-mist/30">
                  <th scope="col" className="p-2">Indicador</th>
                  <th scope="col" className="p-2">Previsto</th>
                  <th scope="col" className="p-2">Realizado</th>
                  <th scope="col" className="p-2">Diferença</th>
                </tr>
              </thead>
              <tbody>
                {comparisons.map(({ label, expected, actual, money }) => (
                  <tr key={label} className="border-b border-mist/20">
                    <th scope="row" className="p-2">{label}</th>
                    <td className="p-2">{metric(expected, money)}</td>
                    <td className="p-2">{metric(actual, money)}</td>
                    <td className="p-2">{metric(expected == null || actual == null ? null : actual - expected, money)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          {selected.sessionImport && (
            <p className="mt-3 break-words text-sm text-mist/80">
              CSV {selected.sessionImport.filename} · {selected.sessionImport.uniqueSessions} registros únicos · {selected.sessionImport.duplicates} duplicados ignorados.
              {" "}{currency.format(selected.sessionImport.pendingReceipts)} a receber antes das taxas, {currency.format(selected.sessionImport.transactionFees)} em taxas e {currency.format(selected.sessionImport.refunds)} em estornos no arquivo.
            </p>
          )}
        </>
      )}

      <form onSubmit={handleSubmit} className="mt-6 grid gap-4 border-t border-mist/20 pt-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h3 className="font-bold">{knownRevision ? "Revisar mês registrado" : "Registrar mês"}</h3>
          {knownRevision && (
            <button type="button" className="text-sm font-bold text-brand-purple underline" onClick={() => loadDraft(null)}>Novo mês</button>
          )}
        </div>
        <label className="flex flex-col gap-1.5 text-sm font-medium sm:max-w-xs">
          Mês do registro
          <input placeholder="AAAA-MM" className={fieldClass} value={draft.month} readOnly={knownRevision !== null} onChange={(event) => handleChange("month", event.target.value)} />
        </label>
        <div className="grid gap-2 rounded-xl border border-mist/20 p-4">
          <label htmlFor="operations-csv" className="text-sm font-medium">Importar CSV de sessões</label>
          <input id="operations-csv" type="file" accept=".csv,text/csv" onChange={handleImport} className="text-sm" />
          <p className="text-xs text-mist/80">
            Use datas ISO com horário e status repassado, a_receber, estornado ou cancelado.
            {" "}<a className="text-brand-purple underline" download="modelo-sessoes.csv" href={template}>Baixar cabeçalho CSV</a>
          </p>
          {imported && <p className="break-words text-xs">{imported.filename} · {imported.duplicates} duplicados ignorados</p>}
        </div>
        <div className="grid gap-4 sm:grid-cols-2">
          {fields.map((field) => (
            <label key={field} className="flex flex-col gap-1.5 text-sm font-medium">
              {operationFields[field]}
              <input
                inputMode={field === "sessions" ? "numeric" : "decimal"}
                className={fieldClass}
                value={draft[field]}
                onChange={(event) => handleChange(field, event.target.value)}
              />
            </label>
          ))}
        </div>
        <p className="text-xs text-mist/80">Informe os recebimentos já conciliados, após estornos e antes das taxas lançadas nos custos variáveis. Deixe valores desconhecidos em branco.</p>
        <label className="flex items-center gap-2 text-sm">
          <input type="checkbox" checked={draft.periodClosed} onChange={(event) => setDraft((prev) => ({ ...prev, periodClosed: event.target.checked }))} />
          Mês encerrado
        </label>
        <div className="flex flex-wrap items-center gap-3">
          <button type="submit" disabled={importing} className="rounded-lg bg-brand-orange px-4 py-2 font-bold text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-purple disabled:opacity-60">Salvar mês</button>
          {error && <p role="alert" className="text-sm text-red-300">{error}</p>}
          <p role="status" className="text-sm text-emerald-300 empty:hidden">{notice}</p>
        </div>
      </form>
    </section>
  );
}
