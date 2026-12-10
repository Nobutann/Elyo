import type { DataStatus, NextStep, Passport } from "@/lib/passport";

export const dimensionLabels: Record<keyof Passport, string> = {
  territorial: "Atratividade territorial",
  technical_energy: "Condição técnico-energética",
  technology_use: "Tecnologia e uso",
  operational_risk: "Risco operacional",
  commercial_readiness: "Prontidão comercial",
  operator_fit: "Aderência ao operador",
};

export const statusLabels: Record<
  DataStatus,
  { text: string; symbol: string }
> = {
  documented: { text: "Documentado", symbol: "✔" },
  declared: { text: "Declarado", symbol: "✎" },
  estimated: { text: "Estimado", symbol: "≈" },
  unknown: { text: "Desconhecido", symbol: "?" },
};

export const nextStepLabels: Record<
  NextStep,
  { title: string; description: string }
> = {
  advance: {
    title: "Avançar",
    description: "Os dados críticos estão conhecidos. Vale seguir com este local.",
  },
  request_data: {
    title: "Pedir dado",
    description: "Falta um documento ou confirmação antes de decidir.",
  },
  inspect: {
    title: "Vistoriar",
    description: "Só a medição ou visita em campo resolve o que falta.",
  },
  discard: {
    title: "Descartar",
    description: "Há um bloqueio que inviabiliza este local.",
  },
};

const knownFields: Record<string, string> = {
  invoice: "Fatura de energia",
  tariffGroup: "Grupo tarifário",
  availablePower: "Potência disponível (kW)",
  siteSecurity: "Segurança do local",
  ownerInterest: "Interesse do dono",
  lgpdConsent: "Consentimento LGPD",
  floorType: "Tipo de piso",
  spots: "Vagas aproveitáveis",
  openingHours: "Horário de funcionamento",
  dwellTime: "Permanência média",
  neighborhood: "Bairro",
  city: "Cidade",
  establishmentType: "Tipo de estabelecimento",
  fitPower: "Potência mínima atendida",
  fitRegion: "Região atendida",
  fitHours: "Funcionamento 24h atendido",
  fitSecurity: "Vigilância exigida atendida",
  chargerType: "Tipo de carregador buscado",
};

export function fieldLabels(key: string): string {
  return knownFields[key] ?? key;
}