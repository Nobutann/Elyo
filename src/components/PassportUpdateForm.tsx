"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import type { Passport } from "@/lib/passport";
import { documentTypeLabels, fieldLabels, statusLabels } from "@/lib/passport-labels";
import {
  applyPassportUpdate,
  booleanFields,
  editableFields,
  numberFields,
} from "@/lib/passport-update";

const emptyForm = { field: "", status: "", value: "", source: "", documentType: "" };

const controlClass =
  "rounded-lg border border-mist/25 bg-ink px-3 py-2 text-mist outline-none focus:ring-2 focus:ring-brand-orange";

export default function PassportUpdateForm({
  id,
  passport,
}: {
  id: string;
  passport: Passport;
}) {
  const router = useRouter();
  const [form, setForm] = useState(emptyForm);
  const [message, setMessage] = useState("");
  const [saving, setSaving] = useState(false);
  const known = form.status !== "unknown";

  function change(key: keyof typeof emptyForm, value: string) {
    setForm((prev) => ({
      ...prev,
      [key]: value,
      ...(key === "field" ? { value: "" } : {}),
    }));
    setMessage("");
  }

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!applyPassportUpdate(passport, form)) {
      setMessage(
        "Preencha o dado, o status, um valor válido e a fonte. Para documentado, escolha o tipo de documento.",
      );
      return;
    }
    setSaving(true);
    try {
      const response = await fetch(`/api/establishments/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(form),
      });
      if (!response.ok) throw new Error();
      setForm(emptyForm);
      setMessage("Dado atualizado.");
      router.refresh();
    } catch {
      setMessage("Não foi possível atualizar o dado.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <section aria-labelledby="update-title" className="mx-auto max-w-5xl px-6 pb-16">
      <h2 id="update-title" className="text-lg font-bold text-brand-orange">
        Atualizar dado
      </h2>

      <form onSubmit={handleSubmit} noValidate className="mt-4 grid gap-4 md:grid-cols-2">
        <div className="flex flex-col gap-1.5">
          <label htmlFor="update-field">Dado</label>
          <select
            id="update-field"
            value={form.field}
            onChange={(e) => change("field", e.target.value)}
            className={controlClass}
          >
            <option value="">Selecione o dado</option>
            {editableFields().map(({ field }) => (
              <option key={field} value={field}>{fieldLabels(field)}</option>
            ))}
          </select>
        </div>
        <div className="flex flex-col gap-1.5">
          <label htmlFor="update-status">Status</label>
          <select
            id="update-status"
            value={form.status}
            onChange={(e) => change("status", e.target.value)}
            className={controlClass}
          >
            <option value="">Selecione o status</option>
            {Object.entries(statusLabels).map(([key, { text }]) => (
              <option key={key} value={key}>{text}</option>
            ))}
          </select>
        </div>

        {known && (
          <>
            <div className="flex flex-col gap-1.5">
              <label htmlFor="update-value">Valor</label>
              {booleanFields.includes(form.field) ? (
                <select
                  id="update-value"
                  value={form.value}
                  onChange={(e) => change("value", e.target.value)}
                  className={controlClass}
                >
                  <option value="">Selecione</option>
                  <option value="yes">Sim</option>
                  <option value="no">Não</option>
                </select>
              ) : (
                <input
                  id="update-value"
                  type="text"
                  inputMode={numberFields.includes(form.field) ? "decimal" : "text"}
                  value={form.value}
                  onChange={(e) => change("value", e.target.value)}
                  className={controlClass}
                />
              )}
            </div>
            {form.status === "documented" && (
              <div className="flex flex-col gap-1.5">
                <label htmlFor="update-document-type">Tipo de documento</label>
                <select
                  id="update-document-type"
                  value={form.documentType}
                  onChange={(e) => change("documentType", e.target.value)}
                  className={controlClass}
                >
                  <option value="">Selecione o documento</option>
                  {Object.entries(documentTypeLabels).map(([key, text]) => (
                    <option key={key} value={key}>{text}</option>
                  ))}
                </select>
              </div>
            )}
            <div className="flex flex-col gap-1.5">
              <label htmlFor="update-source">Fonte</label>
              <input
                id="update-source"
                type="text"
                value={form.source}
                onChange={(e) => change("source", e.target.value)}
                className={controlClass}
              />
            </div>
          </>
        )}

        <div className="flex items-center gap-4 md:col-span-2">
          <button
            type="submit"
            disabled={saving}
            className="rounded-lg bg-brand-orange px-6 py-3 font-bold text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-purple"
          >
            Atualizar
          </button>
          <p role="status">{message}</p>
        </div>
      </form>
    </section>
  );
}