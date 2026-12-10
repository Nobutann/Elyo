"use client";

import { useState } from "react";
import { consentTerms, CONSENT_VERSION } from "@/lib/consent";
import {
  decisionAuthorities,
  dwellTimes,
  emptyEstablishmentForm,
  revenueModels,
  tariffGroups,
  validateEstablishment,
  type EstablishmentErrors,
  type EstablishmentFormValues,
} from "@/lib/establishment";
import { establishmentTypes, OTHER_CITY, rmrCities } from "@/lib/site";
import { MAX_FILE_BYTES } from "@/lib/uploads";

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
  type = "text",
}: BaseProps & {
  value: string;
  inputMode?: "text" | "decimal" | "numeric" | "tel" | "email";
  type?: "text" | "email" | "tel";
}) {
  return (
    <div className="flex flex-col gap-1.5">
      <label htmlFor={id} className="text-sm font-medium text-mist">
        {label}
      </label>
      <input
        id={id}
        name={id}
        type={type}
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

function Block({
  title,
  why,
  accent = "purple",
  children,
}: {
  title: string;
  why: string;
  accent?: "orange" | "purple";
  children: React.ReactNode;
}) {
  return (
    <fieldset className={fieldsetClass}>
      <legend
        className={`px-2 text-lg font-bold ${accent === "orange" ? "text-brand-orange" : "text-brand-purple"}`}
      >
        {title}
      </legend>
      <p className="text-sm text-mist/70">{why}</p>
      {children}
    </fieldset>
  );
}

function FileField({
  id,
  label,
  hint,
  error,
  accept,
  multiple = false,
  onChange,
}: {
  id: string;
  label: string;
  hint: string;
  error?: string;
  accept: string;
  multiple?: boolean;
  onChange: (files: File[]) => void;
}) {
  return (
    <div className="flex flex-col gap-1.5">
      <label htmlFor={id} className="text-sm font-medium text-mist">
        {label}
      </label>
      <input
        id={id}
        name={id}
        type="file"
        accept={accept}
        multiple={multiple}
        onChange={(e) => onChange(Array.from(e.target.files ?? []))}
        aria-invalid={error ? true : undefined}
        aria-describedby={describedBy(id, hint, error)}
        className="text-sm text-mist file:mr-3 file:rounded-lg file:border-0 file:bg-brand-purple/20 file:px-3 file:py-2 file:font-bold file:text-brand-purple"
      />
      <Messages id={id} hint={hint} error={error} />
    </div>
  );
}

export type SelectedFiles = { invoice: File | null; photos: File[] };

const MAX_PHOTOS = 5;

function fileErrors(files: SelectedFiles) {
  const errors: { invoice?: string; photos?: string } = {};
  if (files.invoice && files.invoice.size > MAX_FILE_BYTES) {
    errors.invoice = "A fatura deve ter até 4 MB.";
  }
  if (files.photos.length > MAX_PHOTOS) {
    errors.photos = `Envie até ${MAX_PHOTOS} fotos.`;
  } else if (files.photos.some((photo) => photo.size > MAX_FILE_BYTES)) {
    errors.photos = "Cada foto deve ter até 4 MB.";
  }
  return errors;
}

export const INVOICE_ACCEPT = "application/pdf,image/jpeg,image/png,image/webp";
export const PHOTO_ACCEPT = "image/jpeg,image/png,image/webp";

type EstablishmentFormProps = {
  sending: boolean;
  onSubmit: (form: EstablishmentFormValues, files: SelectedFiles) => void;
};

export default function EstablishmentForm({ sending, onSubmit }: EstablishmentFormProps) {
  const [form, setForm] = useState<EstablishmentFormValues>(emptyEstablishmentForm);
  const [files, setFiles] = useState<SelectedFiles>({ invoice: null, photos: [] });
  const [errors, setErrors] = useState<EstablishmentErrors & { invoice?: string; photos?: string }>({});

  const handleChange: ChangeHandler = (id, value) => {
    setForm((prev) => ({ ...prev, [id]: value }));
    setErrors((prev) => ({ ...prev, [id]: undefined }));
  };

  function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const result = validateEstablishment(form);
    const uploadErrors = fileErrors(files);
    if (!result.ok || Object.keys(uploadErrors).length > 0) {
      setErrors({ ...(result.ok ? {} : result.errors), ...uploadErrors });
      return;
    }
    setErrors({});
    onSubmit(form, files);
  }

  const cityChoices: [string, string][] = [
    ...rmrCities.map((city): [string, string] => [city, city]),
    [OTHER_CITY, "Outra cidade"],
  ];

  return (
    <form onSubmit={handleSubmit} noValidate className="mt-8 grid gap-6 md:grid-cols-2">
      <Block
        title="O local"
        accent="orange"
        why="Identifica o espaço. Nome, endereço e contato só são mostrados ao operador que decidir avançar."
      >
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
        <SelectField
          id="city"
          label="Cidade"
          value={form.city}
          error={errors.city}
          choices={cityChoices}
          placeholder="Selecione a cidade"
          hint="Nesta etapa a Elyo atende a Região Metropolitana do Recife."
          onChange={handleChange}
        />
        {form.city === OTHER_CITY && (
          <TextField
            id="otherCity"
            label="Qual cidade?"
            value={form.otherCity}
            hint="O local fica registrado, mas fora da região atendida nesta etapa."
            onChange={handleChange}
          />
        )}
        <TextField id="neighborhood" label="Bairro" value={form.neighborhood} onChange={handleChange} />
        <TextField id="address" label="Endereço" value={form.address} hint="A Elyo confere o endereço no mapa." onChange={handleChange} />
      </Block>

      <Block
        title="Uso do espaço"
        why="Vagas, horário e tempo de permanência mostram que tipo de recarga combina com o local."
      >
        <TextField id="spots" label="Vagas que podem receber recarga" value={form.spots} error={errors.spots} hint="Deixe em branco se não souber." inputMode="numeric" onChange={handleChange} />
        <TextField id="openingHours" label="Horário de funcionamento" value={form.openingHours} hint="Ex.: 24 horas, ou 6h às 22h." onChange={handleChange} />
        <SelectField id="dwellTime" label="Quanto tempo os veículos ficam no local, em média?" value={form.dwellTime} choices={Object.entries(dwellTimes)} placeholder="Não sei" onChange={handleChange} />
      </Block>

      <Block
        title="Energia"
        why="A fatura mostra quanta energia o imóvel já contrata. É o primeiro filtro que o operador olha."
      >
        <FileField
          id="invoice"
          label="Fatura de energia (PDF ou foto)"
          hint="Uma fatura recente, até 4 MB. Se não tiver agora, envie depois."
          error={errors.invoice}
          accept={INVOICE_ACCEPT}
          onChange={(selected) => {
            setFiles((prev) => ({ ...prev, invoice: selected[0] ?? null }));
            setErrors((prev) => ({ ...prev, invoice: undefined }));
          }}
        />
        <SelectField id="tariffGroup" label="Grupo tarifário" value={form.tariffGroup} choices={Object.entries(tariffGroups)} placeholder="Não sei" hint="Está na fatura." onChange={handleChange} />
        {form.tariffGroup === "A4" && (
          <TextField id="contractedDemand" label="Demanda contratada (kW)" value={form.contractedDemand} error={errors.contractedDemand} hint="Está na fatura do grupo A." inputMode="decimal" onChange={handleChange} />
        )}
        <TextField id="availablePower" label="Potência disponível (kW)" value={form.availablePower} error={errors.availablePower} hint="Estimativa. Só a vistoria confirma. Deixe em branco se não souber." inputMode="decimal" onChange={handleChange} />
      </Block>

      <Block
        title="Fotos"
        why="Fotos das vagas, do acesso e do quadro de energia evitam uma visita só para conhecer o espaço."
      >
        <FileField
          id="photos"
          label="Fotos das vagas, do acesso e do quadro de energia"
          hint={`Até ${MAX_PHOTOS} fotos (JPEG, PNG ou WEBP), cada uma com até 4 MB.`}
          error={errors.photos}
          accept={PHOTO_ACCEPT}
          multiple
          onChange={(selected) => {
            setFiles((prev) => ({ ...prev, photos: selected }));
            setErrors((prev) => ({ ...prev, photos: undefined }));
          }}
        />
      </Block>

      <Block
        title="Segurança"
        why="O carregador fica exposto: vigilância e iluminação pesam na escolha do local."
      >
        <SelectField id="siteSecurity" label="O local tem vigilância ou controle de acesso?" value={form.siteSecurity} choices={yesNo} placeholder="Não sei" onChange={handleChange} />
        <SelectField id="lighting" label="As vagas têm iluminação à noite?" value={form.lighting} choices={yesNo} placeholder="Não sei" onChange={handleChange} />
        <SelectField id="theftHistory" label="Houve furto ou vandalismo no local nos últimos 12 meses?" value={form.theftHistory} choices={yesNo} placeholder="Não sei" onChange={handleChange} />
      </Block>

      <Block
        title="Interesse e decisão"
        why="Saber quem decide e que formato de receita interessa evita conversas que não avançam."
      >
        <SelectField id="ownerInterest" label="O responsável pelo local tem interesse em receber recarga?" value={form.ownerInterest} choices={yesNo} placeholder="Ainda não decidiu" onChange={handleChange} />
        <SelectField id="decisionAuthority" label="Quem decide sobre obras no imóvel?" value={form.decisionAuthority} choices={Object.entries(decisionAuthorities)} placeholder="Não sei" onChange={handleChange} />
        <SelectField id="revenueModel" label="Que formato de receita aceitaria?" value={form.revenueModel} choices={Object.entries(revenueModels)} placeholder="Não sei" onChange={handleChange} />
      </Block>

      <Block
        title="Contato de quem decide"
        accent="orange"
        why="Fica guardado à parte do diagnóstico e só é compartilhado com o operador que decidir avançar."
      >
        <TextField id="contactName" label="Nome" value={form.contactName} error={errors.contactName} onChange={handleChange} />
        <TextField id="contactRole" label="Cargo" value={form.contactRole} onChange={handleChange} />
        <TextField id="contactPhone" label="Telefone com DDD" type="tel" inputMode="tel" value={form.contactPhone} error={errors.contactPhone} onChange={handleChange} />
        <TextField id="contactEmail" label="E-mail" type="email" inputMode="email" value={form.contactEmail} error={errors.contactEmail} hint="Informe pelo menos o telefone ou o e-mail." onChange={handleChange} />
      </Block>

      <Block
        title="Consentimento (LGPD)"
        accent="orange"
        why="Explica quem vê os dados, para quê e como retirar o consentimento."
      >
        <ul className="list-disc space-y-2 pl-5 text-sm text-mist/80">
          {consentTerms.map((term) => (
            <li key={term}>{term}</li>
          ))}
        </ul>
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
              Li e aceito os termos acima (versão {CONSENT_VERSION}).
            </label>
          </div>
          {errors.lgpdConsent && (
            <p id="lgpdConsent-error" role="alert" className="text-sm text-red-300">
              {errors.lgpdConsent}
            </p>
          )}
        </div>
      </Block>

      <div className="md:col-span-2">
        <button
          type="submit"
          disabled={sending}
          className="rounded-lg bg-brand-orange px-6 py-3 font-bold text-ink transition hover:brightness-110 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-purple focus-visible:ring-offset-2 focus-visible:ring-offset-ink"
        >
          {sending ? "Enviando..." : "Enviar para diagnóstico"}
        </button>
      </div>
    </form>
  );
}
