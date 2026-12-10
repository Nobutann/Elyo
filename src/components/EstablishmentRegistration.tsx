"use client";

import { useState } from "react";
import EstablishmentForm from "@/components/EstablishmentForm";
import PassportView from "@/components/PassportView";
import type {
  EstablishmentFormValues,
  EstablishmentSubmission,
} from "@/lib/establishment";

const saveMessages = {
  saving: "Salvando...",
  saved: "Local salvo.",
  failed: "Não foi possível salvar o local.",
};

const buttonClass =
  "rounded-lg border border-brand-purple px-4 py-2 font-bold text-brand-purple transition hover:bg-brand-purple/15 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-orange";

export default function EstablishmentRegistration() {
  const [submission, setSubmission] = useState<EstablishmentSubmission | null>(null);
  const [form, setForm] = useState<EstablishmentFormValues | null>(null);
  const [saveState, setSaveState] = useState<keyof typeof saveMessages>("saving");

  async function save(values: EstablishmentFormValues) {
    setSaveState("saving");
    try {
      const response = await fetch("/api/establishments", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(values),
      });
      setSaveState(response.ok ? "saved" : "failed");
    } catch {
      setSaveState("failed");
    }
  }

  function handleSubmit(
    result: EstablishmentSubmission,
    values: EstablishmentFormValues,
  ) {
    setSubmission(result);
    setForm(values);
    void save(values);
  }

  if (submission && form) {
    return (
      <>
        <PassportView
          title={`Passaporte: ${submission.name}`}
          passport={submission.passport}
        />
        <div className="mx-auto flex max-w-5xl flex-wrap items-center gap-4 px-6 pb-16">
          <p role="status">{saveMessages[saveState]}</p>
          {saveState === "failed" && (
            <button type="button" onClick={() => void save(form)} className={buttonClass}>
              Tentar de novo
            </button>
          )}
          <button
            type="button"
            disabled={saveState === "saving"}
            onClick={() => setSubmission(null)}
            className={buttonClass}
          >
            Cadastrar outro local
          </button>
        </div>
      </>
    );
  }

  return (
    <main className="mx-auto max-w-5xl px-6 pb-16">
      <h1 className="text-3xl font-bold md:text-4xl">Cadastro do estabelecimento</h1>
      <p className="mt-2 text-mist/80">
        Responda o que souber. Campo em branco entra no Passaporte como
        desconhecido.
      </p>
      <EstablishmentForm onSubmit={handleSubmit} />
    </main>
  );
}