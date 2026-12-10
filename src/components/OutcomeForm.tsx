"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { outcomeStatusLabels, parseOutcome } from "@/lib/outcome";

const controlClass =
  "rounded-lg border border-mist/25 bg-ink px-3 py-2 text-mist outline-none focus:ring-2 focus:ring-brand-orange";

export default function OutcomeForm({
  establishmentId,
  operators,
}: {
  establishmentId: string;
  operators: { id: string; name: string }[];
}) {
  const router = useRouter();
  const emptyForm = { operatorId: operators.length === 1 ? operators[0].id : "", status: "", reason: "" };
  const [form, setForm] = useState(emptyForm);
  const [message, setMessage] = useState("");
  const [saving, setSaving] = useState(false);

  function change(key: keyof typeof emptyForm, value: string) {
    setForm((prev) => ({ ...prev, [key]: value }));
    setMessage("");
  }

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const body = { ...form, establishmentId };
    if (!parseOutcome(body)) {
      setMessage("Escolha o operador e o desfecho. Quando não fechou, informe o motivo.");
      return;
    }
    setSaving(true);
    try {
      const response = await fetch("/api/outcomes", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });
      if (!response.ok) throw new Error();
      setForm(emptyForm);
      setMessage("Desfecho registrado.");
      router.refresh();
    } catch {
      setMessage("Não foi possível registrar o desfecho.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} noValidate className="mt-4 grid gap-4 md:grid-cols-2">
      <div className="flex flex-col gap-1.5">
        <label htmlFor="outcome-operator">Operador</label>
        <select
          id="outcome-operator"
          value={form.operatorId}
          onChange={(e) => change("operatorId", e.target.value)}
          className={controlClass}
        >
          <option value="">Selecione o operador</option>
          {operators.map((operator) => (
            <option key={operator.id} value={operator.id}>{operator.name}</option>
          ))}
        </select>
      </div>
      <div className="flex flex-col gap-1.5">
        <label htmlFor="outcome-status">Desfecho</label>
        <select
          id="outcome-status"
          value={form.status}
          onChange={(e) => change("status", e.target.value)}
          className={controlClass}
        >
          <option value="">Selecione o desfecho</option>
          {Object.entries(outcomeStatusLabels).map(([key, text]) => (
            <option key={key} value={key}>{text}</option>
          ))}
        </select>
      </div>
      <div className="flex flex-col gap-1.5 md:col-span-2">
        <label htmlFor="outcome-reason">
          Motivo {form.status === "not_closed" ? "(obrigatório)" : "(opcional)"}
        </label>
        <textarea
          id="outcome-reason"
          rows={2}
          maxLength={500}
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
          Registrar desfecho
        </button>
        <p role="status">{message}</p>
      </div>
    </form>
  );
}
