"use client";

import { useCallback, useEffect, useState } from "react";
import { decisionLabels, parseOutcome } from "@/lib/outcome";

type SavedOutcome = {
  id: string;
  operator: string;
  decision: keyof typeof decisionLabels;
  reason: string;
  establishments: { name: string };
};

const emptyForm = { establishmentId: "", operator: "", decision: "", reason: "" };

const controlClass =
  "rounded-lg border border-mist/25 bg-ink px-3 py-2 text-mist outline-none focus:ring-2 focus:ring-brand-orange";

export default function OutcomeLog({
  establishments,
}: {
  establishments: { id: string; name: string }[];
}) {
  const [form, setForm] = useState(emptyForm);
  const [outcomes, setOutcomes] = useState<SavedOutcome[]>([]);
  const [message, setMessage] = useState("");
  const [saving, setSaving] = useState(false);

  const load = useCallback(async () => {
    try {
      const response = await fetch("/api/outcomes");
      // A lista de desfechos identifica os locais e é só da equipe
      if (response.status === 401) return;
      if (!response.ok) throw new Error();
      setOutcomes((await response.json()).outcomes);
    } catch {
      setMessage("Não foi possível carregar os desfechos.");
    }
  }, []);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    void load();
  }, [load]);

  function change(key: keyof typeof emptyForm, value: string) {
    setForm((prev) => ({ ...prev, [key]: value }));
    setMessage("");
  }

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!parseOutcome(form)) {
      setMessage("Preencha todos os campos.");
      return;
    }
    setSaving(true);
    try {
      const response = await fetch("/api/outcomes", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(form),
      });
      if (!response.ok) throw new Error();
      setForm(emptyForm);
      setMessage("Desfecho registrado.");
      await load();
    } catch {
      setMessage("Não foi possível registrar o desfecho.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <section aria-labelledby="outcome-title" className="mt-10">
      <h2 id="outcome-title" className="text-lg font-bold text-brand-orange">
        Registro de desfecho
      </h2>

      <form onSubmit={handleSubmit} noValidate className="mt-4 grid gap-4 md:grid-cols-2">
        <div className="flex flex-col gap-1.5">
          <label htmlFor="outcome-establishment">Local</label>
          <select
            id="outcome-establishment"
            value={form.establishmentId}
            onChange={(e) => change("establishmentId", e.target.value)}
            className={controlClass}
          >
            <option value="">Selecione o local</option>
            {establishments.map((item) => (
              <option key={item.id} value={item.id}>{item.name}</option>
            ))}
          </select>
        </div>
        <div className="flex flex-col gap-1.5">
          <label htmlFor="outcome-operator">Operador</label>
          <input
            id="outcome-operator"
            type="text"
            value={form.operator}
            onChange={(e) => change("operator", e.target.value)}
            className={controlClass}
          />
        </div>
        <div className="flex flex-col gap-1.5">
          <label htmlFor="outcome-decision">Decisão</label>
          <select
            id="outcome-decision"
            value={form.decision}
            onChange={(e) => change("decision", e.target.value)}
            className={controlClass}
          >
            <option value="">Selecione a decisão</option>
            {Object.entries(decisionLabels).map(([key, label]) => (
              <option key={key} value={key}>{label}</option>
            ))}
          </select>
        </div>
        <div className="flex flex-col gap-1.5">
          <label htmlFor="outcome-reason">Motivo</label>
          <input
            id="outcome-reason"
            type="text"
            value={form.reason}
            onChange={(e) => change("reason", e.target.value)}
            className={controlClass}
          />
        </div>
        <div className="flex items-center gap-4 md:col-span-2">
          <button
            type="submit"
            disabled={saving}
            className="rounded-lg bg-brand-orange px-6 py-3 font-bold text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-purple"
          >
            Registrar
          </button>
          <p role="status">{message}</p>
        </div>
      </form>

      <ul className="mt-6 flex flex-col gap-3">
        {outcomes.map((item) => (
          <li key={item.id} className="rounded-lg border border-mist/15 p-4">
            <p className="font-bold">
              {item.establishments.name}: {decisionLabels[item.decision]}
            </p>
            <p className="text-sm text-mist/70">{item.operator}. {item.reason}</p>
          </li>
        ))}
      </ul>
    </section>
  );
}