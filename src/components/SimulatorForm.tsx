"use client";

import { useState } from "react";
import { validateInput, type FormErrors, type RawForm, type ValidForm } from "@/lib/validate";

const initial: RawForm = {
  usableSpots: "2",
  budget: "30000",
  targetMonths: "36",
  plugInVisitsPerDay: "10",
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
    <div className="flex flex-col gap-1.5">
      <label htmlFor={id} className="text-sm font-medium text-mist">
        {label}
      </label>
      <input
        id={id}
        name={id}
        type="text"
        inputMode="decimal"
        value={value}
        onChange={(e) => onChange(id, e.target.value)}
        aria-invalid={error ? true : undefined}
        aria-describedby={describedBy || undefined}
        className={`rounded-lg border bg-ink/60 px-3 py-2 text-mist outline-none transition focus:ring-2 focus:ring-brand-orange ${
          error ? "border-red-400" : "border-mist/25 focus:border-brand-orange"
        }`}
      />
      {hint && (
        <p id={hintId} className="text-xs text-mist/60">
          {hint}
        </p>
      )}
      {error && (
        <p id={errorId} role="alert" className="text-sm text-red-300">
          {error}
        </p>
      )}
    </div>
  );
}

type SimulatorFormProps = {
  initialValues?: RawForm;
  onSubmit: (value: ValidForm) => void;
  onInvalid: () => void;
};

export default function SimulatorForm({ initialValues, onSubmit, onInvalid }: SimulatorFormProps) {
  const [form, setForm] = useState<RawForm>(initialValues ?? initial);
  const [errors, setErrors] = useState<FormErrors>({});

  function handleChange(id: keyof RawForm, value: string) {
    setForm((prev) => ({ ...prev, [id]: value }));
  }

  function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const validation = validateInput(form);
    if (!validation.ok) {
      setErrors(validation.errors);
      onInvalid();
      return;
    }
    setErrors({});
    onSubmit(validation.value);
  }

  return (
    <form
      onSubmit={handleSubmit}
      noValidate
      className="mt-8 grid gap-6 md:grid-cols-2"
    >
      <fieldset className="flex flex-col gap-4 rounded-2xl border border-mist/15 bg-ink/70 p-6 backdrop-blur">
        <legend className="px-2 text-lg font-bold text-brand-orange">
          Local e objetivo
        </legend>
        <Field id="usableSpots" label="Vagas aproveitáveis" value={form.usableSpots} error={errors.usableSpots} onChange={handleChange} />
        <Field id="budget" label="Quanto posso investir (R$)" value={form.budget} error={errors.budget} onChange={handleChange} />
        <Field id="targetMonths" label="Prazo para recuperar (meses)" value={form.targetMonths} error={errors.targetMonths} onChange={handleChange} />
      </fieldset>

      <fieldset className="flex flex-col gap-4 rounded-2xl border border-mist/15 bg-ink/70 p-6 backdrop-blur">
        <legend className="px-2 text-lg font-bold text-brand-purple">
          Movimento e potência
        </legend>
        <Field id="plugInVisitsPerDay" label="Visitas de carros elétricos por dia" hint="Deixe em branco se ainda não mediu." value={form.plugInVisitsPerDay} error={errors.plugInVisitsPerDay} onChange={handleChange} />
        <Field id="totalKw" label="Potência disponível no pico (kW)" hint="Deixe em branco se ainda não confirmou." value={form.totalKw} error={errors.totalKw} onChange={handleChange} />
      </fieldset>

      <div className="md:col-span-2">
        <button
          type="submit"
          className="rounded-lg bg-brand-orange px-6 py-3 font-bold text-ink transition hover:brightness-110 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-purple focus-visible:ring-offset-2 focus-visible:ring-offset-ink"
        >
          Simular
        </button>
      </div>
    </form>
  );
}