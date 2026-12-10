import { parseNumberField } from "@/lib/form";
import type { DataPoint, Passport } from "@/lib/passport";
import { establishmentTypes } from "@/lib/site";

const SOURCE = "Formulário do estabelecimento";

export type EstablishmentFormValues = {
  name: string;
  city: string;
  state: string;
  neighborhood: string;
  type: string;
  spots: string;
  openingHours: string;
  dwellTime: string;
  ownerInterest: string;
  siteSecurity: string;
  hasInvoice: string;
  tariffGroup: string;
  availablePower: string;
  lgpdConsent: boolean;
};

export type EstablishmentErrors = Partial<
  Record<keyof EstablishmentFormValues, string>
>;

export type EstablishmentSubmission = { name: string; passport: Passport };

export type EstablishmentResult =
  | { ok: true; value: EstablishmentSubmission }
  | { ok: false; errors: EstablishmentErrors };

export const emptyEstablishmentForm: EstablishmentFormValues = {
  name: "",
  city: "",
  state: "PE",
  neighborhood: "",
  type: "",
  spots: "",
  openingHours: "",
  dwellTime: "",
  ownerInterest: "",
  siteSecurity: "",
  hasInvoice: "",
  tariffGroup: "",
  availablePower: "",
  lgpdConsent: false,
};

const unknownPoint: DataPoint = { value: null, status: "unknown", source: null };

function declared(value: DataPoint["value"]): DataPoint {
  return { value, status: "declared", source: SOURCE };
}

function fromText(raw: string): DataPoint {
  const text = raw.trim();
  return text ? declared(text) : unknownPoint;
}

function fromYesNo(raw: string): DataPoint {
  if (raw === "yes") return declared(true);
  if (raw === "no") return declared(false);
  return unknownPoint;
}

function isInvalidNumber(parsed: ReturnType<typeof parseNumberField>): boolean {
  return (
    parsed.status === "invalid" || (parsed.status === "ok" && parsed.value < 0)
  );
}

export function validateEstablishment(
  form: EstablishmentFormValues,
): EstablishmentResult {
  const errors: EstablishmentErrors = {};
  const spots = parseNumberField(form.spots);
  const power = parseNumberField(form.availablePower);

  if (!form.name.trim()) errors.name = "Informe o nome do estabelecimento.";
  if (!(form.type in establishmentTypes)) {
    errors.type = "Selecione o tipo de estabelecimento.";
  }
  if (
    isInvalidNumber(spots) ||
    (spots.status === "ok" && !Number.isInteger(spots.value))
  ) {
    errors.spots = "Informe um número inteiro de vagas ou deixe em branco.";
  }
  if (isInvalidNumber(power)) {
    errors.availablePower = "Informe a potência em kW ou deixe em branco.";
  }
  if (!form.lgpdConsent) {
    errors.lgpdConsent = "O consentimento é necessário para registrar o local.";
  }

  if (Object.keys(errors).length > 0) return { ok: false, errors };

  const city = form.city.trim();
  const typeKey = form.type as keyof typeof establishmentTypes;

  const passport: Passport = {
    territorial: {
      city: declared(city ? `${city}/${form.state}` : form.state),
      neighborhood: fromText(form.neighborhood),
      establishmentType: declared(establishmentTypes[typeKey]),
    },
    technical_energy: {
      invoice:
        form.hasInvoice === "yes" ? declared("Disponível para envio") : unknownPoint,
      tariffGroup:
        form.tariffGroup === "B3" || form.tariffGroup === "A4"
          ? declared(form.tariffGroup)
          : unknownPoint,
      // O estabelecimento não mede potência, só a vistoria confirma
      availablePower:
        power.status === "ok"
          ? { value: power.value, status: "estimated", source: SOURCE }
          : unknownPoint,
    },
    technology_use: {
      spots: spots.status === "ok" ? declared(spots.value) : unknownPoint,
      openingHours: fromText(form.openingHours),
      dwellTime: fromText(form.dwellTime),
    },
    operational_risk: {
      siteSecurity: fromYesNo(form.siteSecurity),
    },
    commercial_readiness: {
      ownerInterest: fromYesNo(form.ownerInterest),
      lgpdConsent: {
        value: true,
        status: "documented",
        source: "Aceite registrado no formulário",
      },
    },
    operator_fit: {},
  };

  return { ok: true, value: { name: form.name.trim(), passport } };
}