"use client";

import { useState } from "react";
import {
  chargerTypes,
  emptyOperatorCriteriaForm,
  validateOperatorCriteria,
  type OperatorCriteria,
  type OperatorCriteriaErrors,
  type OperatorCriteriaFormValues,
} from "@/lib/operator-criteria";

type FieldKey = keyof OperatorCriteriaFormValues;
type ChangeHandler = (id: FieldKey, value: string | boolean) => void;

const controlClass = (error?: string) =>
  `rounded-lg border bg-ink px-3 py-2 text-mist outline-none focus:ring-2 focus:ring-brand-orange ${
    error ? "border-red-400" : "border-mist/25 focus:border-brand-orange"
  }`;

function describedBy(id: string, hint?: string, error?: string) {
  return (
    [hint ? `${id}-hint` : null, error ? `${id}-error` : null]
      .filter(Boolean)
      .join(" ") || undefined
  );
}

type FieldProps = {
  id: FieldKey;
  label: string;
  value: string;
  error?: string;
  hint?: string;
  onChange: ChangeHandler;
};

function Messages({ id, hint, error }: { id: string; hint?: string; error?: string }) {
  return (
    <>
      {hint && (
        <p id={`${id}-hint`} className="text-xs text-mist/60">
          {hint}
        </p>
      )}
      {error && (
        <p id={`${id}-error`} role="alert" className="text-sm text-red-300">
          {error}
        </p>
      )}
    </>
  );
}

function TextField({
  id,
  label,
  value,
  error,
  hint,
  onChange,
  inputMode = "text",
}: FieldProps & { inputMode?: "text" | "decimal" }) {
  return (
    <div className="flex flex-col gap-1.5">
      <label htmlFor={id} className="text-sm font-medium text-mist">
        {label}
      </label>
      <input
        id={id}
        name={id}
        type="text"
        inputMode={inputMode}
        value={value}
        onChange={(e) => onChange(id, e.target.value)}
        aria-invalid={error ? true : undefined}
        aria-describedby={describedBy(id, hint, error)}
        className={controlClass(error)}
      />
      <Messages id={id} hint={hint} error={error} />
    </div>
  );
}

function SelectField({
  id,
  label,
  value,
  onChange,
  choices,
  placeholder,
}: FieldProps & { choices: [string, string][]; placeholder: string }) {
  return (
    <div className="flex flex-col gap-1.5">
      <label htmlFor={id} className="text-sm font-medium text-mist">
        {label}
      </label>
      <select
        id={id}
        name={id}
        value={value}
        onChange={(e) => onChange(id, e.target.value)}
        className={controlClass()}
      >
        <option value="">{placeholder}</option>
        {choices.map(([key, name]) => (
          <option key={key} value={key}>
            {name}
          </option>
        ))}
      </select>
    </div>
  );
}

function CheckboxField({
  id,
  label,
  checked,
  onChange,
}: {
  id: FieldKey;
  label: string;
  checked: boolean;
  onChange: ChangeHandler;
}) {
  return (
    <div className="flex items-start gap-3">
      <input
        id={id}
        name={id}
        type="checkbox"
        checked={checked}
        onChange={(e) => onChange(id, e.target.checked)}
        className="mt-1 h-4 w-4 accent-brand-orange"
      />
      <label htmlFor={id} className="text-sm text-mist">
        {label}
      </label>
    </div>
  );
}

const fieldsetClass =
  "flex flex-col gap-4 rounded-2xl border border-mist/15 bg-ink/70 p-6 backdrop-blur";

type OperatorCriteriaFormProps = {
  onSubmit: (criteria: OperatorCriteria) => void;
};

export default function OperatorCriteriaForm({ onSubmit }: OperatorCriteriaFormProps) {
  const [form, setForm] = useState<OperatorCriteriaFormValues>(
    emptyOperatorCriteriaForm,
  );
  const [errors, setErrors] = useState<OperatorCriteriaErrors>({});

  const handleChange: ChangeHandler = (id, value) => {
    setForm((prev) => ({ ...prev, [id]: value }));
    setErrors((prev) => ({ ...prev, [id]: undefined }));
  };

  function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const result = validateOperatorCriteria(form);
    if (!result.ok) {
      setErrors(result.errors);
      return;
    }
    setErrors({});
    onSubmit(result.value);
  }

  return (
    <form onSubmit={handleSubmit} noValidate className="mt-8 grid gap-6 md:grid-cols-2">
      <fieldset className={fieldsetClass}>
        <legend className="px-2 text-lg font-bold text-brand-orange">Operador</legend>
        <TextField id="name" label="Nome do operador" value={form.name} error={errors.name} onChange={handleChange} />
        <TextField
          id="regions"
          label="Cidades de interesse"
          value={form.regions}
          hint="Separe por vírgula. Em branco, qualquer cidade."
          onChange={handleChange}
        />
      </fieldset>

      <fieldset className={fieldsetClass}>
        <legend className="px-2 text-lg font-bold text-brand-purple">Critérios do ponto</legend>
        <TextField
          id="minPower"
          label="Potência mínima disponível (kW)"
          value={form.minPower}
          error={errors.minPower}
          hint="Deixe em branco se não for um critério."
          inputMode="decimal"
          onChange={handleChange}
        />
        <SelectField
          id="chargerType"
          label="Tipo de carregador"
          value={form.chargerType}
          choices={Object.entries(chargerTypes)}
          placeholder="Sem preferência"
          onChange={handleChange}
        />
        <CheckboxField id="requires24h" label="Exige funcionamento 24 horas" checked={form.requires24h} onChange={handleChange} />
        <CheckboxField id="requiresSecurity" label="Exige vigilância ou controle de acesso" checked={form.requiresSecurity} onChange={handleChange} />
      </fieldset>

      <div className="md:col-span-2">
        <button
          type="submit"
          className="rounded-lg bg-brand-orange px-6 py-3 font-bold text-ink transition hover:brightness-110 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-purple focus-visible:ring-offset-2 focus-visible:ring-offset-ink"
        >
          Aplicar ao Passaporte de exemplo
        </button>
      </div>
    </form>
  );
}