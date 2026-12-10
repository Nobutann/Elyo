import { normalizePassport, type Passport } from "@/lib/passport";
import { formatPointValue } from "@/lib/passport-labels";
import type { UploadKind } from "@/lib/uploads";

// Rótulos em linguagem do estabelecimento, sem vocabulário do operador
const knownLabels: [keyof Passport, string, string][] = [
  ["territorial", "establishmentType", "Tipo de local"],
  ["territorial", "city", "Cidade"],
  ["territorial", "neighborhood", "Bairro"],
  ["territorial", "address", "Endereço"],
  ["technology_use", "spots", "Vagas que podem receber recarga"],
  ["technology_use", "openingHours", "Horário de funcionamento"],
  ["technology_use", "dwellTime", "Tempo médio dos veículos no local"],
  ["technical_energy", "tariffGroup", "Grupo tarifário"],
  ["technical_energy", "contractedDemand", "Demanda contratada (kW)"],
  ["technical_energy", "availablePower", "Potência disponível (kW, estimada)"],
  ["operational_risk", "siteSecurity", "Vigilância ou controle de acesso"],
  ["operational_risk", "lighting", "Iluminação nas vagas"],
  ["operational_risk", "theftHistory", "Furto ou vandalismo nos últimos 12 meses"],
  ["commercial_readiness", "ownerInterest", "Interesse em receber recarga"],
  ["commercial_readiness", "decisionMaker", "Quem decide sobre obras"],
  ["commercial_readiness", "revenueModel", "Formato de receita aceito"],
];

const toConfirmLabels: [keyof Passport, string, string][] = [
  ["technical_energy", "tariffGroup", "Grupo tarifário"],
  ["technical_energy", "availablePower", "Potência disponível"],
  ["technology_use", "spots", "Vagas que podem receber recarga"],
  ["operational_risk", "siteSecurity", "Vigilância ou controle de acesso"],
  ["commercial_readiness", "ownerInterest", "Interesse em receber recarga"],
];

export type EstablishmentSummary = {
  known: { label: string; value: string }[];
  missing: { upload: UploadKind; label: string; reason: string }[];
  toConfirm: string[];
};

export function summarizeForEstablishment(stored: Passport): EstablishmentSummary {
  const passport = normalizePassport(stored);
  const point = (dimension: keyof Passport, field: string) => passport[dimension][field];

  const known = knownLabels
    .filter(([dimension, field]) => point(dimension, field).status !== "unknown")
    .map(([dimension, field, label]) => ({
      label,
      value: formatPointValue(point(dimension, field).value),
    }));

  const missing: EstablishmentSummary["missing"] = [];
  if (point("technical_energy", "invoice").status !== "documented") {
    missing.push({
      upload: "invoice",
      label: "Enviar a fatura de energia",
      reason: "A fatura mostra quanta energia o imóvel já contrata.",
    });
  }
  if (point("operational_risk", "photos").status !== "documented") {
    missing.push({
      upload: "photo",
      label: "Enviar fotos das vagas, do acesso e do quadro de energia",
      reason: "As fotos ajudam a avaliar o espaço sem precisar de visita.",
    });
  }

  const toConfirm = toConfirmLabels
    .filter(([dimension, field]) => {
      const status = point(dimension, field).status;
      return status === "unknown" || status === "estimated";
    })
    .map(([, , label]) => label);

  return { known, missing, toConfirm };
}
