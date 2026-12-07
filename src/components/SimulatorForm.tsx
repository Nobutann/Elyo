"use client";

import { useState } from "react";
import { validateInput, type FormErrors, type RawForm } from "@/lib/validate";
import { evaluateScenario, type EvaluateResult } from "@/lib/calc";
import { defaultAssumptions } from "@/lib/defaults";

const initial: RawForm = {
  usableSpots: "2",
  budget: "30000",
  targetMonths: "36",
  plugInVisitsPerDay: "10",
  adoption: "30",
  totalKw: "14",
};

type FieldProps = {
  id: keyof RawForm;
  label: string;
  hint?: string;
  value: string;
  error?: string;
  onChange: (id: keyof RawForm, value: string) => void;
};

function Field({ id, label, hint, value, error, onChange }: FieldProps) {
  const hintId = `${id}-hint`;
  const errorId = `${id}-error`;
  const describedBy = [hint ? hintId : null, error ? errorId : null]
    .filter(Boolean)
    .join(" ");

  return (
    <div>
      <label htmlFor={id}>{label}</label>
      <input
        id={id}
        name={id}
        type="text"
        inputMode="decimal"
        value={value}
        onChange={(e) => onChange(id, e.target.value)}
        aria-invalid={error ? true : undefined}
        aria-describedby={describedBy || undefined}
      />
      {hint && <p id={hintId}>{hint}</p>}
      {error && (
        <p id={errorId} role="alert">
          {error}
        </p>
      )}
    </div>
  );
}

export default function SimulatorForm() {
  const [form, setForm] = useState<RawForm>(initial);
  const [errors, setErrors] = useState<FormErrors>({});
  const [result, setResult] = useState<EvaluateResult | null>(null);

  function handleChange(id: keyof RawForm, value: string) {
    setForm((prev) => ({ ...prev, [id]: value }));
  }

  function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const validation = validateInput(form);
    if (!validation.ok) {
      setErrors(validation.errors);
      setResult(null);
      return;
    }
    setErrors({});
    const v = validation.value;
    setResult(
      evaluateScenario({
        ...defaultAssumptions,
        points: 2,
        plugInVisitsPerDay: v.plugInVisitsPerDay,
        adoption: v.adoption,
        totalKw: v.totalKw,
        budget: v.budget,
        usableSpots: v.usableSpots,
        targetMonths: v.targetMonths,
      }),
    );
  }

  return (
    <form onSubmit={handleSubmit} noValidate>
      <fieldset>
        <legend>Local e objetivo</legend>
        <Field id="usableSpots" label="Vagas aproveitáveis" value={form.usableSpots} error={errors.usableSpots} onChange={handleChange} />
        <Field id="budget" label="Quanto posso investir (R$)" value={form.budget} error={errors.budget} onChange={handleChange} />
        <Field id="targetMonths" label="Prazo para recuperar (meses)" value={form.targetMonths} error={errors.targetMonths} onChange={handleChange} />
      </fieldset>

      <fieldset>
        <legend>Movimento e potência</legend>
        <Field id="plugInVisitsPerDay" label="Visitas de carros elétricos por dia" hint="Deixe em branco se ainda não mediu." value={form.plugInVisitsPerDay} error={errors.plugInVisitsPerDay} onChange={handleChange} />
        <Field id="adoption" label="Adesão esperada (%)" hint="Deixe em branco se ainda não sabe." value={form.adoption} error={errors.adoption} onChange={handleChange} />
        <Field id="totalKw" label="Potência disponível no pico (kW)" hint="Deixe em branco se ainda não confirmou." value={form.totalKw} error={errors.totalKw} onChange={handleChange} />
      </fieldset>

      <button type="submit">Simular</button>

      {result && (
        <section aria-labelledby="result-title">
          <h2 id="result-title">Resultado bruto (2 pontos)</h2>
          <pre>{JSON.stringify(result, null, 2)}</pre>
        </section>
      )}
    </form>
  );
}