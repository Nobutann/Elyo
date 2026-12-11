"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import OperatorCriteriaForm from "@/components/OperatorCriteriaForm";
import type { OperatorCriteria, OperatorCriteriaFormValues } from "@/lib/operator-criteria";
import { operatorStorageKey } from "@/lib/operator-storage";

export default function OperatorCriteriaRegistration() {
  const router = useRouter();
  const [sending, setSending] = useState(false);
  const [error, setError] = useState("");

  async function handleSubmit(_criteria: OperatorCriteria, form: OperatorCriteriaFormValues) {
    setSending(true);
    setError("");
    try {
      const response = await fetch("/api/operators", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(form),
      });
      if (!response.ok) throw new Error();
      const { id, accessKey } = await response.json();
      localStorage.setItem(operatorStorageKey(id), JSON.stringify({ name: form.name.trim(), accessKey }));
      router.push(`/comparativo?operador=${id}`);
    } catch {
      setError("Não foi possível salvar a ficha. Tente de novo.");
      setSending(false);
    }
  }

  return (
    <main className="mx-auto max-w-5xl px-6 pb-16">
      <h1 className="text-3xl font-bold md:text-4xl">Ficha de critérios do operador</h1>
      <p className="mt-2 text-mist/80">
        Grátis. Usamos seus critérios para montar o comparativo de 3 a 5 locais.
      </p>
      <p className="mt-2 text-sm text-mist/70">
        Critério em branco não é avaliado. Dado que o local não informou fica
        como desconhecido e não descarta.
      </p>
      {error && (
        <p role="alert" className="mt-4 text-red-300">
          {error}
        </p>
      )}
      <OperatorCriteriaForm sending={sending} onSubmit={handleSubmit} />
    </main>
  );
}
