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
import { establishmentTypes, rmrCities } from "@/lib/site";

type FieldKey = keyof OperatorCriteriaFormValues;
type ChangeHandler = (id: FieldKey, value: string | boolean | string[]) => void;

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
  hint,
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
        aria-describedby={describedBy(id, hint)}
        className={controlClass()}
      >
        <option value="">{placeholder}</option>
        {choices.map(([key, name]) => (
          <option key={key} value={key}>
            {name}
          </option>
        ))}
      </select>
      <Messages id={id} hint={hint} />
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

function CheckboxGroup({
  id,
  legend,
  hint,
  error,
  choices,
  selected,
  onChange,
}: {
  id: "regions" | "siteTypes";
  legend: string;
  hint: string;
  error?: string;
  choices: [string, string][];
  selected: string[];
  onChange: ChangeHandler;
}) {
  return (
    <fieldset aria-describedby={describedBy(id, hint, error)} className="flex flex-col gap-2">
      <legend className="text-sm font-medium text-mist">{legend}</legend>
      <div className="grid gap-2 sm:grid-cols-2">
        {choices.map(([key, name]) => {
          const inputId = `${id}-${key}`;
          return (
            <div key={key} className="flex items-start gap-2">
              <input
                id={inputId}
                type="checkbox"
                checked={selected.includes(key)}
                onChange={(e) =>
                  onChange(
                    id,
                    e.target.checked ? [...selected, key] : selected.filter((item) => item !== key),
                  )
                }
                className="mt-1 h-4 w-4 accent-brand-orange"
              />
              <label htmlFor={inputId} className="text-sm text-mist">
                {name}
              </label>
            </div>
          );
        })}
      </div>
      <Messages id={id} hint={hint} error={error} />
    </fieldset>
  );
}

const fieldsetClass =
  "flex flex-col gap-4 rounded-2xl border border-mist/15 bg-ink/70 p-6 backdrop-blur";

type OperatorCriteriaFormProps = {
  sending?: boolean;
  onSubmit: (criteria: OperatorCriteria, form: OperatorCriteriaFormValues) => void;
};

export default function OperatorCriteriaForm({ sending = false, onSubmit }: OperatorCriteriaFormProps) {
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
    onSubmit(result.value, form);
  }

  return (
    <form onSubmit={handleSubmit} noValidate className="mt-8 grid gap-6 md:grid-cols-2">
      <fieldset className={fieldsetClass}>
        <legend className="px-2 text-lg font-bold text-brand-orange">Operador</legend>
        <TextField id="name" label="Nome do operador" value={form.name} error={errors.name} onChange={handleChange} />
        <CheckboxGroup
          id="regions"
          legend="Municípios de interesse"
          hint="Nenhum marcado: qualquer município da RMR."
          error={errors.regions}
          choices={rmrCities.map((city): [string, string] => [city, city])}
          selected={form.regions}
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
          hint="Comparado com a permanência média do local: AC para permanência longa, DC para curta."
          value={form.chargerType}
          choices={Object.entries(chargerTypes)}
          placeholder="Sem preferência"
          onChange={handleChange}
        />
        <TextField
          id="minSpots"
          label="Vagas mínimas"
          value={form.minSpots}
          error={errors.minSpots}
          hint="Deixe em branco se não for um critério."
          inputMode="decimal"
          onChange={handleChange}
        />
        <CheckboxGroup
          id="siteTypes"
          legend="Tipos de local preferidos"
          hint="Nenhum marcado: qualquer tipo."
          error={errors.siteTypes}
          choices={Object.entries(establishmentTypes)}
          selected={form.siteTypes}
          onChange={handleChange}
        />
        <CheckboxField id="requires24h" label="Exige funcionamento 24 horas" checked={form.requires24h} onChange={handleChange} />
        <CheckboxField id="requiresSecurity" label="Exige vigilância ou controle de acesso" checked={form.requiresSecurity} onChange={handleChange} />
      </fieldset>

      <div className="md:col-span-2">
        <button
          type="submit"
          disabled={sending}
          className="rounded-lg bg-brand-orange px-6 py-3 font-bold text-ink transition hover:brightness-110 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-purple focus-visible:ring-offset-2 focus-visible:ring-offset-ink"
        >
          {sending ? "Salvando..." : "Ver locais compatíveis"}
        </button>
      </div>
    </form>
  );
}