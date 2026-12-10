"use client";

import { useState } from "react";
import {
  emptyEstablishmentForm,
  validateEstablishment,
  type EstablishmentErrors,
  type EstablishmentFormValues,
  type EstablishmentSubmission,
} from "@/lib/establishment";
import { establishmentTypes, states } from "@/lib/site";

type FieldKey = keyof EstablishmentFormValues;
type ChangeHandler = (id: FieldKey, value: string | boolean) => void;

type BaseProps = {
  id: FieldKey;
  label: string;
  error?: string;
  hint?: string;
  onChange: ChangeHandler;
};

function describedBy(id: string, hint?: string, error?: string) {
  return (
    [hint ? `${id}-hint` : null, error ? `${id}-error` : null]
      .filter(Boolean)
      .join(" ") || undefined
  );
}

function Messages({ id, hint, error }: Pick<BaseProps, "hint" | "error"> & { id: string }) {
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

const controlClass = (error?: string) =>
  `rounded-lg border bg-ink px-3 py-2 text-mist outline-none focus:ring-2 focus:ring-brand-orange ${
    error ? "border-red-400" : "border-mist/25 focus:border-brand-orange"
  }`;

function TextField({
  id,
  label,
  value,
  error,
  hint,
  onChange,
  inputMode = "text",
}: BaseProps & { value: string; inputMode?: "text" | "decimal" | "numeric" }) {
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
  error,
  hint,
  onChange,
  choices,
  placeholder,
}: BaseProps & {
  value: string;
  choices: [string, string][];
  placeholder?: string;
}) {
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
        aria-invalid={error ? true : undefined}
        aria-describedby={describedBy(id, hint, error)}
        className={controlClass(error)}
      >
        {placeholder && <option value="">{placeholder}</option>}
        {choices.map(([key, name]) => (
          <option key={key} value={key}>
            {name}
          </option>
        ))}
      </select>
      <Messages id={id} hint={hint} error={error} />
    </div>
  );
}

const yesNo: [string, string][] = [
  ["yes", "Sim"],
  ["no", "Não"],
];

const fieldsetClass =
  "flex flex-col gap-4 rounded-2xl border border-mist/15 bg-ink/70 p-6 backdrop-blur";

type EstablishmentFormProps = {
  onSubmit: (
    submission: EstablishmentSubmission,
    form: EstablishmentFormValues,
  ) => void;
};

export default function EstablishmentForm({ onSubmit }: EstablishmentFormProps) {
  const [form, setForm] = useState<EstablishmentFormValues>(emptyEstablishmentForm);
  const [errors, setErrors] = useState<EstablishmentErrors>({});

  const handleChange: ChangeHandler = (id, value) => {
    setForm((prev) => ({ ...prev, [id]: value }));
    setErrors((prev) => ({ ...prev, [id]: undefined }));
  };

  function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const result = validateEstablishment(form);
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
        <legend className="px-2 text-lg font-bold text-brand-orange">Local</legend>
        <TextField id="name" label="Nome do estabelecimento" value={form.name} error={errors.name} onChange={handleChange} />
        <SelectField
          id="type"
          label="Tipo de estabelecimento"
          value={form.type}
          error={errors.type}
          choices={Object.entries(establishmentTypes)}
          placeholder="Selecione o tipo"
          onChange={handleChange}
        />
        <div className="grid grid-cols-[minmax(0,1fr)_5rem] gap-4">
          <TextField id="city" label="Cidade" value={form.city} onChange={handleChange} />
          <SelectField id="state" label="UF" value={form.state} choices={states.map((s) => [s, s])} onChange={handleChange} />
        </div>
        <TextField id="neighborhood" label="Bairro" value={form.neighborhood} onChange={handleChange} />
      </fieldset>

      <fieldset className={fieldsetClass}>
        <legend className="px-2 text-lg font-bold text-brand-purple">Uso do espaço</legend>
        <TextField id="spots" label="Vagas aproveitáveis" value={form.spots} error={errors.spots} hint="Deixe em branco se não souber." inputMode="numeric" onChange={handleChange} />
        <TextField id="openingHours" label="Horário de funcionamento" value={form.openingHours} hint="Ex.: 24 horas, ou 6h às 22h." onChange={handleChange} />
        <TextField id="dwellTime" label="Permanência média dos veículos" value={form.dwellTime} hint="Ex.: 2 horas, ou pernoite." onChange={handleChange} />
        <SelectField id="siteSecurity" label="O local tem vigilância ou controle de acesso?" value={form.siteSecurity} choices={yesNo} placeholder="Não sei" onChange={handleChange} />
      </fieldset>

      <fieldset className={fieldsetClass}>
        <legend className="px-2 text-lg font-bold text-brand-purple">Energia</legend>
        <SelectField id="hasInvoice" label="Você pode enviar a fatura de energia?" value={form.hasInvoice} choices={yesNo} placeholder="Ainda não sei" onChange={handleChange} />
        <SelectField
          id="tariffGroup"
          label="Grupo tarifário"
          value={form.tariffGroup}
          choices={[
            ["B3", "B3 (baixa tensão, comercial)"],
            ["A4", "A4 (média tensão)"],
          ]}
          placeholder="Não sei"
          hint="Está na fatura de energia."
          onChange={handleChange}
        />
        <TextField id="availablePower" label="Potência disponível (kW)" value={form.availablePower} error={errors.availablePower} hint="Estimativa. Só a vistoria confirma. Deixe em branco se não souber." inputMode="decimal" onChange={handleChange} />
      </fieldset>

      <fieldset className={fieldsetClass}>
        <legend className="px-2 text-lg font-bold text-brand-orange">Interesse e consentimento</legend>
        <SelectField id="ownerInterest" label="O dono tem interesse em receber recarga?" value={form.ownerInterest} choices={yesNo} placeholder="Ainda não decidiu" onChange={handleChange} />
        <div className="flex flex-col gap-1.5">
          <div className="flex items-start gap-3">
            <input
              id="lgpdConsent"
              name="lgpdConsent"
              type="checkbox"
              checked={form.lgpdConsent}
              onChange={(e) => handleChange("lgpdConsent", e.target.checked)}
              aria-invalid={errors.lgpdConsent ? true : undefined}
              aria-describedby={errors.lgpdConsent ? "lgpdConsent-error" : undefined}
              className="mt-1 h-4 w-4 accent-brand-orange"
            />
            <label htmlFor="lgpdConsent" className="text-sm text-mist">
              Autorizo o uso dos dados informados para avaliar este local e
              compartilhá-los com operadores de recarga, conforme a LGPD.
            </label>
          </div>
          {errors.lgpdConsent && (
            <p id="lgpdConsent-error" role="alert" className="text-sm text-red-300">
              {errors.lgpdConsent}
            </p>
          )}
        </div>
      </fieldset>

      <div className="md:col-span-2">
        <button
          type="submit"
          className="rounded-lg bg-brand-orange px-6 py-3 font-bold text-ink transition hover:brightness-110 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-purple focus-visible:ring-offset-2 focus-visible:ring-offset-ink"
        >
          Gerar Passaporte
        </button>
      </div>
    </form>
  );
}