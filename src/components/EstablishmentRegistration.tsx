"use client";

import { useState } from "react";
import EstablishmentForm from "@/components/EstablishmentForm";
import PassportView from "@/components/PassportView";
import type { EstablishmentSubmission } from "@/lib/establishment";

export default function EstablishmentRegistration() {
  const [submission, setSubmission] = useState<EstablishmentSubmission | null>(null);

  if (submission) {
    return (
      <>
        <PassportView
          title={`Passaporte: ${submission.name}`}
          passport={submission.passport}
        />
        <div className="mx-auto max-w-5xl px-6 pb-16">
          <button
            type="button"
            onClick={() => setSubmission(null)}
            className="rounded-lg border border-brand-purple px-4 py-2 font-bold text-brand-purple transition hover:bg-brand-purple/15 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-orange"
          >
            Voltar ao formulário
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
      <EstablishmentForm onSubmit={setSubmission} />
    </main>
  );
}