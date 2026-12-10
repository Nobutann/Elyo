"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { parseCostEntry } from "@/lib/passport-costs";
import { costStageLabels } from "@/lib/passport-labels";

const emptyForm = { stage: "", minutes: "", amount: "" };

const controlClass =
  "rounded-lg border border-mist/25 bg-ink px-3 py-2 text-mist outline-none focus:ring-2 focus:ring-brand-orange";

export default function PassportCostForm({ id }: { id: string }) {
  const router = useRouter();
  const [form, setForm] = useState(emptyForm);
  const [message, setMessage] = useState("");
  const [saving, setSaving] = useState(false);

  function change(key: keyof typeof emptyForm, value: string) {
    setForm((prev) => ({ ...prev, [key]: value }));
    setMessage("");
  }

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const entry = parseCostEntry(form);
    if (!entry.ok) {
      setMessage(entry.error);
      return;
    }
    setSaving(true);
    try {
      const response = await fetch(`/api/establishments/${id}/costs`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(form),
      });
      if (!response.ok) throw new Error();
      setForm(emptyForm);
      setMessage("Custo registrado.");
      router.refresh();
    } catch {
      setMessage("Não foi possível registrar o custo.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} noValidate className="mt-4 grid gap-4 md:grid-cols-3">
      <div className="flex flex-col gap-1.5">
        <label htmlFor="cost-stage">Etapa</label>
        <select
          id="cost-stage"
          value={form.stage}
          onChange={(e) => change("stage", e.target.value)}
          className={controlClass}
        >
          <option value="">Selecione a etapa</option>
          {Object.entries(costStageLabels).map(([key, text]) => (
            <option key={key} value={key}>{text}</option>
          ))}
        </select>
      </div>
      <div className="flex flex-col gap-1.5">
        <label htmlFor="cost-minutes">Tempo gasto (min)</label>
        <input
          id="cost-minutes"
          type="text"
          inputMode="decimal"
          value={form.minutes}
          onChange={(e) => change("minutes", e.target.value)}
          className={controlClass}
        />
      </div>
      <div className="flex flex-col gap-1.5">
        <label htmlFor="cost-amount">Custo (R$)</label>
        <input
          id="cost-amount"
          type="text"
          inputMode="decimal"
          value={form.amount}
          onChange={(e) => change("amount", e.target.value)}
          className={controlClass}
        />
      </div>
      <div className="flex items-center gap-4 md:col-span-3">
        <button
          type="submit"
          disabled={saving}
          className="rounded-lg bg-brand-orange px-6 py-3 font-bold text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-purple"
        >
          Registrar custo
        </button>
        <p role="status">{message}</p>
      </div>
    </form>
  );
}
