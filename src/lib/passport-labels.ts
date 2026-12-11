import type { CostStage } from "@/lib/passport-costs";
import type {
  DataPoint,
  DataStatus,
  DocumentType,
  NextStep,
  NextStepReason,
  Passport,
} from "@/lib/passport";
import type { GapResolver } from "@/lib/passport-summary";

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
    description: "Há um bloqueio que impede seguir com este local.",
  },
};

export const reasonLabels: Record<NextStepReason, string> = {
  owner_not_interested: "o dono não tem interesse",
  no_available_power: "não há potência disponível",
  operator_criterion_not_met: "um critério do operador não é atendido",
  outside_service_region: "fora da região atendida nesta etapa",
  invoice_missing: "falta o arquivo da fatura",
  tariff_group_unknown: "falta o grupo tarifário",
  owner_interest_unknown: "falta confirmar o interesse do dono",
  consent_unknown: "falta o consentimento LGPD",
  consent_denied: "o consentimento LGPD foi negado",
  power_unknown: "a potência disponível é desconhecida",
  power_estimated: "a potência disponível é só estimada",
  security_unknown: "a segurança do local é desconhecida",
  operator_criterion_estimated:
    "um critério do operador não é atendido, mas o dado do local é estimado",
  critical_data_known: "os dados críticos estão conhecidos",
};

export const resolverLabels: Record<GapResolver, string> = {
  establishment: "Estabelecimento",
  elyo: "Elyo",
  inspection: "Vistoria",
};

const statusCountWords: Record<DataStatus, [string, string]> = {
  documented: ["documentado", "documentados"],
  declared: ["declarado", "declarados"],
  estimated: ["estimado", "estimados"],
  unknown: ["desconhecido", "desconhecidos"],
};

export function formatStatusCounts(counts: Record<DataStatus, number>): string {
  const parts = (Object.keys(statusCountWords) as DataStatus[])
    .filter((status) => counts[status] > 0)
    .map((status) => {
      const [singular, plural] = statusCountWords[status];
      return `${counts[status]} ${counts[status] === 1 ? singular : plural}`;
    });
  return parts.length > 0 ? parts.join(" · ") : "Nenhum dado registrado";
}

export function formatReasons(reasons: NextStepReason[]): string {
  const labels = reasons.map((reason) => reasonLabels[reason]);
  if (labels.length <= 1) return labels.join("");
  return `${labels.slice(0, -1).join(", ")} e ${labels[labels.length - 1]}`;
}

export const documentTypeLabels: Record<DocumentType, string> = {
  invoice: "Fatura",
  photo: "Foto",
  term: "Termo",
  map: "Mapa",
  inspection: "Vistoria",
};

export const costStageLabels: Record<CostStage, string> = {
  prospecting: "Prospecção",
  collection: "Coleta",
  analysis: "Análise",
  engineer_review: "Revisão do engenheiro",
  travel: "Deslocamento",
  paid_data: "Dados pagos",
};

export function formatPointValue(value: DataPoint["value"]): string {
  if (value === null) return "Sem informação";
  if (typeof value === "boolean") return value ? "Sim" : "Não";
  return String(value);
}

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
  address: "Endereço",
  nearbyChargers: "Eletropostos publicados na cidade",
  insideServiceRegion: "Dentro da Região Metropolitana do Recife",
  utility: "Distribuidora",
  contractedDemand: "Demanda contratada (kW)",
  networkCapacity: "Capacidade real da rede",
  compatibleCharging: "Recarga compatível",
  spotCover: "Cobertura das vagas",
  lighting: "Iluminação nas vagas",
  theftHistory: "Furto ou vandalismo nos últimos 12 meses",
  accessControl: "Acesso controlado",
  photos: "Fotos do local",
  decisionMaker: "Decisor identificado",
  ownerAuthorization: "Autorização do proprietário",
  revenueModel: "Formato de receita aceito",
  fitPower: "Potência mínima atendida",
  fitRegion: "Região atendida",
  fitHours: "Funcionamento 24h atendido",
  fitSecurity: "Vigilância exigida atendida",
  chargerType: "Tipo de carregador buscado",
  fitSiteType: "Tipo de local preferido atendido",
  fitMinSpots: "Vagas mínimas atendidas",
  fitChargerDwell: "Carregador compatível com a permanência",
};

export function fieldLabels(key: string): string {
  return knownFields[key] ?? key;
}