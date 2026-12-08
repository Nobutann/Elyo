import { parseNumberField } from "./form";
import type { ChargingPricing } from "./charging-references";

export type RawForm = {
  usableSpots: string;
  budget: string;
  targetMonths: string;
  plugInVisitsPerDay: string;
  totalKw: string;
  pricePerKwh?: string;
  activationFee?: string;
};

export type ValidForm = {
  usableSpots: number;
  budget: number;
  targetMonths: number;
  plugInVisitsPerDay: number | null;
  totalKw: number | null;
  pricing?: ChargingPricing;
};

export type FormErrors = Partial<Record<keyof RawForm, string>>;

export type ValidationResult =
  | { ok: true; value: ValidForm }
  | { ok: false; errors: FormErrors };

type Rule = {
  required: boolean;
  integer?: boolean;
  min?: number;
  minExclusive?: boolean;
  max?: number;
  label: string;
};

const rules: Record<keyof RawForm, Rule> = {
  usableSpots: { required: true, integer: true, min: 1, label: "Informe um número inteiro de vagas (mínimo 1)." },
  budget: { required: true, min: 0, minExclusive: true, label: "Informe um valor maior que zero." },
  targetMonths: { required: true, integer: true, min: 1, label: "Informe um número inteiro de meses (mínimo 1)." },
  plugInVisitsPerDay: { required: false, min: 0, label: "Informe um valor maior ou igual a zero." },
  totalKw: { required: false, min: 0, minExclusive: true, label: "Informe uma potência maior que zero." },
  pricePerKwh: { required: true, min: 0, label: "Informe um preço maior ou igual a zero." },
  activationFee: { required: true, min: 0, label: "Informe uma taxa maior ou igual a zero." },
};

export function validateInput(raw: RawForm): ValidationResult {
  const errors: FormErrors = {};
  const values: Record<string, number | null> = {};
  const hasPricing = raw.pricePerKwh !== undefined || raw.activationFee !== undefined;

  (Object.keys(rules) as (keyof RawForm)[]).forEach((key) => {
    const rule = rules[key];
    if (!hasPricing && (key === "pricePerKwh" || key === "activationFee")) return;
    const parsed = parseNumberField(raw[key] ?? "");

    if (parsed.status === "empty") {
      if (rule.required) errors[key] = "Campo obrigatório.";
      else values[key] = null;
      return;
    }
    if (parsed.status === "invalid") {
      errors[key] = "Digite apenas números.";
      return;
    }

    const v = parsed.value;
    const belowMin =
      rule.min !== undefined && (rule.minExclusive ? v <= rule.min : v < rule.min);
    const aboveMax = rule.max !== undefined && v > rule.max;
    const notInteger = rule.integer && !Number.isInteger(v);

    if (!Number.isFinite(v) || belowMin || aboveMax || notInteger) {
      errors[key] = rule.label;
      return;
    }
    values[key] = v;
  });

  if (Object.keys(errors).length > 0) return { ok: false, errors };

  const pricePerKwh = values.pricePerKwh;
  const activationFee = values.activationFee;
  return {
    ok: true,
    value: {
      usableSpots: values.usableSpots as number,
      budget: values.budget as number,
      targetMonths: values.targetMonths as number,
      plugInVisitsPerDay: values.plugInVisitsPerDay,
      totalKw: values.totalKw,
      ...(typeof pricePerKwh === "number" && typeof activationFee === "number"
        ? { pricing: { pricePerKwh, activationFee, reference: null } }
        : {}),
    },
  };
}

export function toRawForm(value: ValidForm): RawForm {
  const text = (n: number | null) => (n === null ? "" : String(n));
  return {
    usableSpots: text(value.usableSpots),
    budget: text(value.budget),
    targetMonths: text(value.targetMonths),
    plugInVisitsPerDay: text(value.plugInVisitsPerDay),
    totalKw: text(value.totalKw),
    ...(value.pricing && {
      pricePerKwh: text(value.pricing.pricePerKwh),
      activationFee: text(value.pricing.activationFee),
    }),
  };
}
