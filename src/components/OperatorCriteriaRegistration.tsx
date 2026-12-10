"use client";

import { useState } from "react";
import OperatorCriteriaForm from "@/components/OperatorCriteriaForm";
import PassportView from "@/components/PassportView";
import { applyOperatorCriteria, type OperatorCriteria } from "@/lib/operator-criteria";
import { sampleEstablishment } from "@/lib/passport-sample";

export default function OperatorCriteriaRegistration() {
  const [criteria, setCriteria] = useState<OperatorCriteria | null>(null);

  if (criteria) {
    return (
      <>
        <PassportView
          {...sampleEstablishment}
          passport={applyOperatorCriteria(sampleEstablishment.passport, criteria)}
          sample
        />
        <div className="mx-auto flex max-w-5xl flex-wrap items-center gap-4 px-6 pb-16 print:hidden">
          <p>Critérios de: {criteria.name}</p>
          <button
            type="button"
            onClick={() => setCriteria(null)}
            className="rounded-lg border border-brand-purple px-4 py-2 font-bold text-brand-purple transition hover:bg-brand-purple/15 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-orange"
          >
            Voltar à ficha
          </button>
        </div>
      </>
    );
  }

  return (
    <main className="mx-auto max-w-5xl px-6 pb-16">
      <h1 className="text-3xl font-bold md:text-4xl">Ficha de critérios do operador</h1>
      <p className="mt-2 text-mist/80">
        Critério em branco não é avaliado. Dado que o local não informou fica
        como desconhecido e não descarta.
      </p>
      <OperatorCriteriaForm onSubmit={setCriteria} />
    </main>
  );
}