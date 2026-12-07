import { parseNumberField } from "./form";

export type RawForm = {
  usableSpots: string;
  budget: string;
  targetMonths: string;
  plugInVisitsPerDay: string;
  adoption: string;
  totalKw: string;
};

export type ValidForm = {
  usableSpots: number;
  budget: number;
  targetMonths: number;
  plugInVisitsPerDay: number | null;
  adoption: number | null; // fração (0 a 1)
  totalKw: number | null;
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
  adoption: { required: false, min: 0, max: 100, label: "Informe um percentual entre 0 e 100." },
  totalKw: { required: false, min: 0, minExclusive: true, label: "Informe uma potência maior que zero." },
};

export function validateInput(raw: RawForm): ValidationResult {
  const errors: FormErrors = {};
  const values: Record<string, number | null> = {};

  (Object.keys(rules) as (keyof RawForm)[]).forEach((key) => {
    const rule = rules[key];
    const parsed = parseNumberField(raw[key]);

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

    if (belowMin || aboveMax || notInteger) {
      errors[key] = rule.label;
      return;
    }
    values[key] = v;
  });

  if (Object.keys(errors).length > 0) return { ok: false, errors };

  return {
    ok: true,
    value: {
      usableSpots: values.usableSpots as number,
      budget: values.budget as number,
      targetMonths: values.targetMonths as number,
      plugInVisitsPerDay: values.plugInVisitsPerDay,
      adoption: values.adoption === null ? null : (values.adoption as number) / 100,
      totalKw: values.totalKw,
    },
  };
}