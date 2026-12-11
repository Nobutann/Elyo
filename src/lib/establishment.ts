import { parseNumberField } from "@/lib/form";
import { NETWORK_CAPACITY_SOURCE, type DataPoint, type Passport } from "@/lib/passport";
import { establishmentTypes, OTHER_CITY, rmrCities } from "@/lib/site";

const SOURCE = "Formulário do estabelecimento";

export const dwellTimes = {
  short: "Até 1 hora",
  medium: "De 1 a 4 horas",
  long: "Mais de 4 horas ou pernoite",
};

export const tariffGroups = {
  B3: "B3 (baixa tensão, comercial)",
  A4: "A4 (média tensão)",
  other: "Outro",
};

export const decisionAuthorities = {
  self: "Eu mesmo",
  owner: "O proprietário",
  administration: "A administração",
};

export const revenueModels = {
  rent: "Aluguel do espaço",
  share: "Percentual da recarga",
  negotiable: "A combinar",
};

export type EstablishmentFormValues = {
  name: string;
  type: string;
  city: string;
  otherCity: string;
  neighborhood: string;
  address: string;
  spots: string;
  openingHours: string;
  dwellTime: string;
  tariffGroup: string;
  contractedDemand: string;
  availablePower: string;
  siteSecurity: string;
  lighting: string;
  theftHistory: string;
  ownerInterest: string;
  decisionAuthority: string;
  revenueModel: string;
  contactName: string;
  contactRole: string;
  contactPhone: string;
  contactEmail: string;
  lgpdConsent: boolean;
};

export type EstablishmentErrors = Partial<Record<keyof EstablishmentFormValues, string>>;

export type DecisionMakerContact = {
  name: string;
  role: string | null;
  phone: string | null;
  email: string | null;
};

export type EstablishmentSubmission = {
  name: string;
  passport: Passport;
  contact: DecisionMakerContact;
};

export type EstablishmentResult =
  | { ok: true; value: EstablishmentSubmission }
  | { ok: false; errors: EstablishmentErrors };

export const emptyEstablishmentForm: EstablishmentFormValues = {
  name: "",
  type: "",
  city: "",
  otherCity: "",
  neighborhood: "",
  address: "",
  spots: "",
  openingHours: "",
  dwellTime: "",
  tariffGroup: "",
  contractedDemand: "",
  availablePower: "",
  siteSecurity: "",
  lighting: "",
  theftHistory: "",
  ownerInterest: "",
  decisionAuthority: "",
  revenueModel: "",
  contactName: "",
  contactRole: "",
  contactPhone: "",
  contactEmail: "",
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

function fromChoice(choices: Record<string, string>, raw: string): DataPoint {
  return Object.hasOwn(choices, raw) ? declared(choices[raw]) : unknownPoint;
}

function isInvalidNumber(parsed: ReturnType<typeof parseNumberField>): boolean {
  return parsed.status === "invalid" || (parsed.status === "ok" && parsed.value < 0);
}

const orNull = (raw: string) => raw.trim() || null;

function isValidPhone(raw: string): boolean {
  const digits = raw.replace(/\D/g, "");
  return digits.length >= 10 && digits.length <= 13;
}

export function validateEstablishment(form: EstablishmentFormValues): EstablishmentResult {
  const errors: EstablishmentErrors = {};
  const spots = parseNumberField(form.spots);
  const power = parseNumberField(form.availablePower);
  const isGroupA = form.tariffGroup === "A4";
  const demand = parseNumberField(isGroupA ? form.contractedDemand : "");
  const insideRegion = rmrCities.includes(form.city);
  const email = form.contactEmail.trim();
  const phone = form.contactPhone.trim();

  if (!form.name.trim()) errors.name = "Informe o nome do estabelecimento.";
  if (!Object.hasOwn(establishmentTypes, form.type)) {
    errors.type = "Selecione o tipo de estabelecimento.";
  }
  if (!insideRegion && form.city !== OTHER_CITY) errors.city = "Selecione a cidade.";
  if (isInvalidNumber(spots) || (spots.status === "ok" && !Number.isInteger(spots.value))) {
    errors.spots = "Informe um número inteiro de vagas ou deixe em branco.";
  }
  if (isInvalidNumber(power)) {
    errors.availablePower = "Informe a potência em kW ou deixe em branco.";
  }
  if (isInvalidNumber(demand)) {
    errors.contractedDemand = "Informe a demanda em kW ou deixe em branco.";
  }
  if (!form.contactName.trim()) errors.contactName = "Informe o nome de quem decide.";
  if (!email && !phone) {
    errors.contactEmail = "Informe um e-mail ou um telefone de contato.";
  } else {
    if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      errors.contactEmail = "Informe um e-mail válido.";
    }
    if (phone && !isValidPhone(phone)) {
      errors.contactPhone = "Informe o telefone com DDD.";
    }
  }
  if (!form.lgpdConsent) {
    errors.lgpdConsent = "O consentimento é necessário para enviar o diagnóstico.";
  }

  if (Object.keys(errors).length > 0) return { ok: false, errors };

  const typeKey = form.type as keyof typeof establishmentTypes;
  const otherCity = form.otherCity.trim();
  const dwell = form.dwellTime;

  const passport: Passport = {
    territorial: {
      city: declared(insideRegion ? `${form.city}/PE` : otherCity || "Outra cidade"),
      neighborhood: fromText(form.neighborhood),
      establishmentType: declared(establishmentTypes[typeKey]),
      address: fromText(form.address),
      nearbyChargers: unknownPoint,
      insideServiceRegion: {
        value: insideRegion,
        status: "documented",
        source: "Conferido pela Elyo no mapa da RMR",
        documentType: "map",
      },
    },
    technical_energy: {
      invoice: unknownPoint,
      tariffGroup:
        form.tariffGroup === "other"
          ? declared("Outro")
          : form.tariffGroup === "B3" || isGroupA
            ? declared(form.tariffGroup)
            : unknownPoint,
      availablePower:
        power.status === "ok"
          ? { value: power.value, status: "estimated", source: SOURCE }
          : unknownPoint,
      utility: insideRegion
        ? { value: "Neoenergia Pernambuco", status: "estimated", source: "Área de concessão do município" }
        : unknownPoint,
      contractedDemand:
        form.tariffGroup === "B3"
          ? declared("Não se aplica (grupo B)")
          : demand.status === "ok"
            ? declared(demand.value)
            : unknownPoint,
      networkCapacity: { value: null, status: "unknown", source: NETWORK_CAPACITY_SOURCE },
    },
    technology_use: {
      spots: spots.status === "ok" ? declared(spots.value) : unknownPoint,
      openingHours: fromText(form.openingHours),
      dwellTime: fromChoice(dwellTimes, dwell),
      compatibleCharging: Object.hasOwn(dwellTimes, dwell)
        ? {
            value: dwell === "short" ? "DC (permanência curta)" : "AC (permanência longa)",
            status: "estimated",
            source: "Estimativa da Elyo pela permanência média",
          }
        : unknownPoint,
      floorType: unknownPoint,
      spotCover: unknownPoint,
    },
    operational_risk: {
      siteSecurity: fromYesNo(form.siteSecurity),
      lighting: fromYesNo(form.lighting),
      theftHistory: fromYesNo(form.theftHistory),
      accessControl: unknownPoint,
      photos: unknownPoint,
    },
    commercial_readiness: {
      ownerInterest: fromYesNo(form.ownerInterest),
      lgpdConsent: {
        value: true,
        status: "documented",
        source: "Aceite registrado no formulário",
        documentType: "term",
      },
      decisionMaker: fromChoice(decisionAuthorities, form.decisionAuthority),
      ownerAuthorization: unknownPoint,
      revenueModel: fromChoice(revenueModels, form.revenueModel),
    },
    operator_fit: {},
  };

  return {
    ok: true,
    value: {
      name: form.name.trim(),
      passport,
      contact: {
        name: form.contactName.trim(),
        role: orNull(form.contactRole),
        phone: orNull(phone),
        email: orNull(email),
      },
    },
  };
}
