"use client";

import { useEffect, useState, type FormEvent } from "react";
import { isOperatorFeedbackKey, listOperatorFeedback, operatorDecisions, recordOperatorFeedback, type OperatorFeedback } from "@/lib/operator-feedback";
import { simulationReportUrl } from "@/lib/report";
import type { SavedSimulation } from "@/lib/storage";

const date = new Intl.DateTimeFormat("pt-BR", {
  dateStyle: "short",
  timeStyle: "short",
  timeZone: "America/Recife",
});

const inputClass = "rounded-lg border border-mist/25 bg-ink px-3 py-2 text-mist outline-none focus:ring-2 focus:ring-brand-orange";

export default function OperatorFeedbackPanel({ saved }: { saved: SavedSimulation }) {
  const [entries, setEntries] = useState<OperatorFeedback[]>([]);
  const [decision, setDecision] = useState("");
  const [reason, setReason] = useState("");
  const [operator, setOperator] = useState("");
  const [error, setError] = useState("");
  const [confirmation, setConfirmation] = useState("");

  useEffect(() => {
    function refresh() {
      try {
        setEntries(listOperatorFeedback(window.localStorage).filter((entry) => entry.simulationId === saved.id));
      } catch {
        setError("O navegador não permitiu acessar os retornos registrados.");
      }
    }
    function handleStorage(event: StorageEvent) {
      if (isOperatorFeedbackKey(event.key)) refresh();
    }

    refresh();
    if (window.location.hash === "#operator-feedback") {
      document.getElementById("operator-feedback")?.scrollIntoView();
    }
    window.addEventListener("storage", handleStorage);
    return () => window.removeEventListener("storage", handleStorage);
  }, [saved.id]);

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    setConfirmation("");
    if (!decision || !reason.trim()) {
      setError("Informe a decisão do operador e o motivo.");
      return;
    }
    try {
      const entry = recordOperatorFeedback(window.localStorage, saved.id, { decision, reason, operator });
      setEntries((prev) => [entry, ...prev]);
      setDecision("");
      setReason("");
      setOperator("");
      setConfirmation("Retorno registrado nesta versão.");
    } catch {
      setError("O retorno não pôde ser salvo. Confira se a versão ainda está no histórico.");
    }
  }

  return (
    <section id="operator-feedback" aria-labelledby="operator-feedback-title" className="mt-8 rounded-2xl border border-mist/20 bg-ink/75 p-6 print:hidden sm:p-8">
      <h2 id="operator-feedback-title" className="text-lg font-bold text-brand-purple">Retorno do operador</h2>
      <p className="mt-2 text-sm text-mist/80">Registre a decisão referente a esta ficha. O histórico fica neste navegador.</p>
      {saved.previousVersionId && (
        <a className="mt-2 inline-block text-sm text-brand-purple underline" href={simulationReportUrl(saved.previousVersionId)}>
          Abrir ficha da versão anterior
        </a>
      )}
      <form onSubmit={handleSubmit} className="mt-5 grid gap-4">
        <div className="grid gap-4 sm:grid-cols-2">
          <label className="flex flex-col gap-1.5 text-sm font-medium">
            Decisão do operador
            <select required value={decision} onChange={(event) => setDecision(event.target.value)} className={inputClass}>
              <option value="">Selecione a decisão</option>
              {Object.entries(operatorDecisions).map(([key, label]) => <option key={key} value={key}>{label}</option>)}
            </select>
          </label>
          <label className="flex flex-col gap-1.5 text-sm font-medium">
            Operador (opcional)
            <input value={operator} onChange={(event) => setOperator(event.target.value)} className={inputClass} />
          </label>
        </div>
        <label className="flex flex-col gap-1.5 text-sm font-medium">
          Motivo ou dados solicitados
          <textarea required rows={3} value={reason} onChange={(event) => setReason(event.target.value)} className={inputClass} />
        </label>
        <div className="flex flex-wrap items-center gap-3">
          <button type="submit" className="rounded-lg bg-brand-orange px-4 py-2 font-bold text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-purple">
            Registrar retorno
          </button>
          {error && <p role="alert" className="text-sm text-red-300">{error}</p>}
          <p role="status" className="text-sm text-emerald-300 empty:hidden">{confirmation}</p>
        </div>
      </form>
      {entries.length > 0 && (
        <ol aria-label="Retornos desta versão" className="mt-6 grid gap-3">
          {entries.map((entry) => (
            <li key={entry.id} className="rounded-xl border border-mist/20 p-4">
              <p className="font-bold">{operatorDecisions[entry.decision]}</p>
              <p className="mt-1 break-words text-sm text-mist/70">
                <time dateTime={entry.createdAt}>{date.format(new Date(entry.createdAt))}</time>
                {entry.operator && ` · ${entry.operator}`}
              </p>
              <p className="mt-2 whitespace-pre-wrap break-words text-sm">{entry.reason}</p>
            </li>
          ))}
        </ol>
      )}
    </section>
  );
}
