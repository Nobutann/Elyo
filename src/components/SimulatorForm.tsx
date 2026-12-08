"use client";

import { useState } from "react";
import { validateInput, type FormErrors, type RawForm, type ValidForm } from "@/lib/validate";
import type { ChargingReference, ChargingReferenceReport } from "@/lib/charging-references";
import { formatCostPerKwh, type EnergyTariff } from "@/lib/energy-tariff";
import { defaultAssumptions } from "@/lib/defaults";
import { accessConditions, demandOrigins, establishmentTypes, powerOrigins, states } from "@/lib/site";

const initial: RawForm = {
  usableSpots: "2",
  budget: "30000",
  targetMonths: "36",
  plugInVisitsPerDay: "",
  totalKw: "",
  city: "",
  state: "PE",
  establishmentType: "",
  demandOrigin: "",
  powerOrigin: "",
};

type FieldProps = {
  id: keyof RawForm;
  label: string;
  hint?: string;
  value: string;
  error?: string;
  onChange: (id: keyof RawForm, value: string) => void;
  inputMode?: "text" | "decimal";
};

function Field({ id, label, hint, value, error, onChange, inputMode = "decimal" }: FieldProps) {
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
        inputMode={inputMode}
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

type SelectFieldProps = Pick<FieldProps, "id" | "label" | "value" | "error" | "onChange"> & {
  choices: [string, string][];
  placeholder?: string;
};

const originForField: Partial<Record<keyof RawForm, "demandOrigin" | "powerOrigin">> = {
  plugInVisitsPerDay: "demandOrigin",
  totalKw: "powerOrigin",
};

function SelectField({ id, label, value, error, onChange, choices, placeholder }: SelectFieldProps) {
  return (
    <div className="flex flex-col gap-1.5">
      <label htmlFor={id} className="text-sm font-medium text-mist">{label}</label>
      <select
        id={id}
        name={id}
        value={value}
        onChange={(event) => onChange(id, event.target.value)}
        aria-invalid={error ? true : undefined}
        aria-describedby={error ? `${id}-error` : undefined}
        className={`rounded-lg border bg-ink px-3 py-2 text-mist outline-none focus:ring-2 focus:ring-brand-orange ${error ? "border-red-400" : "border-mist/25"}`}
      >
        {placeholder && <option value="">{placeholder}</option>}
        {choices.map(([value, name]) => <option key={value} value={value}>{name}</option>)}
      </select>
      {error && <p id={`${id}-error`} role="alert" className="text-sm text-red-300">{error}</p>}
    </div>
  );
}

type SimulatorFormProps = {
  initialValues?: RawForm;
  initialReference?: ChargingReference | null;
  initialEnergyReference?: EnergyTariff | null;
  defaultPrice: number;
  defaultEnergyAndFees: number;
  onSubmit: (value: ValidForm) => void;
  onInvalid: () => void;
};

export default function SimulatorForm({
  initialValues,
  initialReference,
  initialEnergyReference,
  defaultPrice,
  defaultEnergyAndFees,
  onSubmit,
  onInvalid,
}: SimulatorFormProps) {
  const usesStudyCost = defaultEnergyAndFees === defaultAssumptions.energyAndFeesPerKwh;
  const [form, setForm] = useState<RawForm>({
    ...initial,
    pricePerKwh: String(defaultPrice),
    activationFee: "0",
    energyBasePerKwh: usesStudyCost ? "1" : String(defaultEnergyAndFees),
    energyExtrasPerKwh: usesStudyCost ? "0.10" : "0",
    ...initialValues,
  });
  const [errors, setErrors] = useState<FormErrors>({});
  const [reference, setReference] = useState(initialReference ?? null);
  const [report, setReport] = useState<ChargingReferenceReport | null>(null);
  const [loading, setLoading] = useState(false);
  const [loadError, setLoadError] = useState(false);
  const [energyReference, setEnergyReference] = useState(initialEnergyReference ?? null);
  const [energyStatus, setEnergyStatus] = useState<"idle" | "loading" | "error">("idle");
  const city = form.city?.trim() ?? "";
  const isPernambuco = form.state === "PE";
  const isOtherPlace = !isPernambuco || (city && city.toLocaleLowerCase("pt-BR") !== "recife");

  async function applyEnergyTariff() {
    setEnergyStatus("loading");
    try {
      const response = await fetch("/api/energy-tariff");
      if (!response.ok) throw new Error("Falha na consulta");
      const { tariff }: { tariff: EnergyTariff } = await response.json();
      setEnergyReference(tariff);
      setForm((prev) => ({ ...prev, energyBasePerKwh: String(tariff.ratePerKwh) }));
      setErrors((prev) => ({ ...prev, energyBasePerKwh: undefined }));
      setEnergyStatus("idle");
    } catch {
      setEnergyStatus("error");
    }
  }

  async function loadReferences() {
    setLoading(true);
    setLoadError(false);
    try {
      const response = await fetch("/api/charging-references");
      if (!response.ok) throw new Error("Falha na consulta");
      setReport(await response.json());
    } catch {
      setLoadError(true);
    } finally {
      setLoading(false);
    }
  }

  function applyReference(id: string) {
    const selected = report?.references.find((item) => item.id === id);
    if (!selected) return;
    setReference(selected);
    setForm((prev) => ({
      ...prev,
      pricePerKwh: String(selected.pricePerKwh),
      activationFee: String(selected.activationFee ?? 0),
    }));
    setErrors((prev) => ({ ...prev, pricePerKwh: undefined, activationFee: undefined }));
  }

  function handleChange(id: keyof RawForm, value: string) {
    const clearedOrigin = !value.trim() && originForField[id];
    setForm((prev) => ({ ...prev, [id]: value, ...(clearedOrigin && { [clearedOrigin]: "" }) }));
    setErrors((prev) => ({ ...prev, [id]: undefined, ...(clearedOrigin && { [clearedOrigin]: undefined }) }));
    if (id === "pricePerKwh" || id === "activationFee") setReference(null);
    if (id === "energyBasePerKwh") setEnergyReference(null);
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
    const { value } = validation;
    onSubmit({
      ...value,
      ...(value.pricing && { pricing: { ...value.pricing, reference } }),
      ...(value.energyCosts && { energyCosts: { ...value.energyCosts, reference: energyReference } }),
    });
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
        <div className="grid grid-cols-[minmax(0,1fr)_5rem] gap-4">
          <Field id="city" label="Cidade" value={form.city ?? ""} error={errors.city} onChange={handleChange} inputMode="text" />
          <SelectField id="state" label="UF" value={form.state ?? "PE"} error={errors.state} choices={states.map((state) => [state, state])} onChange={handleChange} />
        </div>
        <SelectField
          id="establishmentType"
          label="Tipo de estabelecimento"
          value={form.establishmentType ?? ""}
          error={errors.establishmentType}
          choices={Object.entries(establishmentTypes)}
          placeholder="Selecione o tipo"
          onChange={handleChange}
        />
        <Field id="usableSpots" label="Vagas aproveitáveis" value={form.usableSpots} error={errors.usableSpots} onChange={handleChange} />
        <SelectField
          id="accessCondition"
          label="Acesso e circulação de veículos"
          value={form.accessCondition ?? ""}
          error={errors.accessCondition}
          choices={Object.entries(accessConditions)}
          placeholder="Ainda não conferido"
          onChange={handleChange}
        />
        <Field id="budget" label="Quanto posso investir (R$)" value={form.budget} error={errors.budget} onChange={handleChange} />
        <Field id="targetMonths" label="Prazo para recuperar (meses)" value={form.targetMonths} error={errors.targetMonths} onChange={handleChange} />
      </fieldset>

      <fieldset className="flex flex-col gap-4 rounded-2xl border border-mist/15 bg-ink/70 p-6 backdrop-blur">
        <legend className="px-2 text-lg font-bold text-brand-purple">
          Movimento e potência
        </legend>
        <Field id="plugInVisitsPerDay" label="Visitas de carros elétricos por dia" hint="Deixe em branco se ainda não tem uma contagem ou estimativa." value={form.plugInVisitsPerDay} error={errors.plugInVisitsPerDay} onChange={handleChange} />
        {form.plugInVisitsPerDay.trim() && (
          <SelectField id="demandOrigin" label="Origem das visitas informadas" value={form.demandOrigin ?? ""} error={errors.demandOrigin} choices={Object.entries(demandOrigins)} placeholder="Selecione a origem" onChange={handleChange} />
        )}
        <Field id="totalKw" label="Potência disponível no pico (kW)" hint="Deixe em branco se ainda não tem uma confirmação ou estimativa." value={form.totalKw} error={errors.totalKw} onChange={handleChange} />
        {form.totalKw.trim() && (
          <SelectField id="powerOrigin" label="Origem da potência informada" value={form.powerOrigin ?? ""} error={errors.powerOrigin} choices={Object.entries(powerOrigins)} placeholder="Selecione a origem" onChange={handleChange} />
        )}
      </fieldset>

      <fieldset className="flex flex-col gap-4 rounded-2xl border border-mist/15 bg-ink/70 p-6 backdrop-blur md:col-span-2">
        <legend className="px-2 text-lg font-bold text-brand-purple">Preço da recarga</legend>
        <div className="flex flex-wrap items-center gap-4">
          <button
            type="button"
            onClick={loadReferences}
            disabled={loading}
            className="rounded-lg border border-brand-purple px-4 py-2 font-bold text-brand-purple transition hover:bg-brand-purple/15 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-orange disabled:opacity-60"
          >
            {loading ? "Consultando preços…" : "Buscar preços em Recife"}
          </button>
          <p className="text-sm text-mist/70">
            {isOtherPlace
              ? `A consulta cobre Recife/PE. Use esses preços como comparação para ${city ? `${city}/${form.state}` : form.state}.`
              : "Use o preço de outro eletroposto como referência para o seu local."}
          </p>
        </div>
        <div role="status" className="text-sm text-mist/80 empty:hidden">
          {loadError && "A consulta falhou. Você pode tentar novamente ou preencher o preço."}
          {report && report.unavailable.length > 0 && (
            <p>Preço indisponível na consulta para {report.unavailable.join(", ")}.</p>
          )}
        </div>
        {report && report.references.length > 0 && (
          <div className="flex flex-col gap-1.5">
            <label htmlFor="charging-reference" className="text-sm font-medium text-mist">Eletroposto de referência</label>
            <select
              id="charging-reference"
              value={report.references.some((item) => item.id === reference?.id) ? reference?.id : ""}
              onChange={(event) => applyReference(event.target.value)}
              className="rounded-lg border border-mist/25 bg-ink px-3 py-2 text-mist outline-none focus:ring-2 focus:ring-brand-orange"
            >
              <option value="" disabled>Selecione um preço publicado</option>
              {report.references.map((item) => (
                <option key={item.id} value={item.id}>
                  {item.station} · {item.publisher} · R$ {item.pricePerKwh.toFixed(2).replace(".", ",")}/kWh
                </option>
              ))}
            </select>
          </div>
        )}
        <div className="grid gap-4 sm:grid-cols-2">
          <Field id="pricePerKwh" label="Preço de venda (R$/kWh)" value={form.pricePerKwh ?? ""} error={errors.pricePerKwh} onChange={handleChange} />
          <Field id="activationFee" label="Taxa de ativação cobrada (R$/sessão)" value={form.activationFee ?? ""} error={errors.activationFee} onChange={handleChange} />
        </div>
        {reference ? (
          <p className="text-sm text-mist/80">
            Referência pública de{" "}
            <a className="text-brand-purple underline" href={reference.url}>{reference.publisher} · {reference.station}</a>
            {" · "}consulta em {new Date(reference.collectedAt).toLocaleDateString("pt-BR", { timeZone: "America/Recife" })}.
            {reference.publishedDate && ` Atualização informada pela fonte em ${reference.publishedDate}.`}
            {reference.activationFee === null && " Taxa de ativação não informada pela fonte. A simulação usa R$ 0 até você ajustar."}
          </p>
        ) : form.pricePerKwh === String(defaultPrice) && form.activationFee === "0" && (
          <p className="text-sm text-mist/70">Os valores iniciais vêm do estudo e podem ser editados.</p>
        )}
      </fieldset>

      <fieldset className="flex flex-col gap-4 rounded-2xl border border-mist/15 bg-ink/70 p-6 backdrop-blur md:col-span-2">
        <legend className="px-2 text-lg font-bold text-brand-purple">Custo de energia</legend>
        <div className="flex flex-wrap items-center gap-4">
          <button
            type="button"
            onClick={applyEnergyTariff}
            disabled={energyStatus === "loading"}
            className="rounded-lg border border-brand-purple px-4 py-2 font-bold text-brand-purple transition hover:bg-brand-purple/15 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-orange disabled:opacity-60"
          >
            {energyStatus === "loading" ? "Consultando tarifa…" : "Usar tarifa B3 da Neoenergia PE"}
          </button>
          <p className="text-sm text-mist/70">
            {isPernambuco
              ? "Referência comercial de baixa tensão. Confira a distribuidora e a classe na fatura."
              : `A consulta cobre a Neoenergia Pernambuco. Para o seu local em ${form.state}, informe o custo pela fatura.`}
          </p>
        </div>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field id="energyBasePerKwh" label="Custo-base da energia (R$/kWh)" value={form.energyBasePerKwh ?? ""} error={errors.energyBasePerKwh} onChange={handleChange} />
          <Field id="energyExtrasPerKwh" label="Adicionais e taxas variáveis (R$/kWh)" hint="Inclua tributos, bandeiras e taxas que ainda não estejam no custo-base informado." value={form.energyExtrasPerKwh ?? ""} error={errors.energyExtrasPerKwh} onChange={handleChange} />
        </div>
        <div role="status" className="text-sm text-mist/80 empty:hidden">
          {energyStatus === "error" && <p>Tarifa pública indisponível. Preencha o custo pela sua fatura ou tente novamente.</p>}
          {energyReference && (
            <p>
              <a className="text-brand-purple underline" href={energyReference.url}>Tabela da Neoenergia Pernambuco</a>
              {" · "}TUSD de {formatCostPerKwh.format(energyReference.tusdPerKwh)} e TE de {formatCostPerKwh.format(energyReference.tePerKwh)} por kWh.
              {" "}Vigência de {energyReference.validFrom.split("-").reverse().join("/")} a {energyReference.validUntil.split("-").reverse().join("/")}.
              {" "}Consulta em {new Date(energyReference.collectedAt).toLocaleDateString("pt-BR", { timeZone: "America/Recife" })}.
              {" "}Confira os adicionais na fatura.
            </p>
          )}
        </div>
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
