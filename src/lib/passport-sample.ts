import { NETWORK_CAPACITY_SOURCE, type Passport } from "@/lib/passport";

const FORM = "Formulário do estabelecimento";
const PHOTOS = "Fotos enviadas pelo estabelecimento";

// Dados fictícios, só para demonstração da tela
export const samplePassport: Passport = {
  territorial: {
    city: { value: "Recife/PE", status: "declared", source: FORM },
    neighborhood: { value: "Boa Viagem", status: "declared", source: FORM },
    establishmentType: { value: "Hotel ou pousada", status: "declared", source: FORM },
    address: { value: "Rua Exemplo, 100, Boa Viagem", status: "documented", source: "Conferido no mapa pela Elyo", documentType: "map" },
    nearbyChargers: { value: "4 eletropostos públicos publicados em Recife", status: "estimated", source: "Mapa público de eletropostos (Vatts e Seguee), consultado em 01/12/2026" },
    insideServiceRegion: { value: true, status: "documented", source: "Conferido pela Elyo no mapa da RMR", documentType: "map" },
  },
  technical_energy: {
    invoice: { value: null, status: "unknown", source: null },
    tariffGroup: { value: "B3", status: "estimated", source: "Tarifa de referência Neoenergia PE" },
    availablePower: { value: null, status: "unknown", source: null },
    utility: { value: "Neoenergia Pernambuco", status: "estimated", source: "Área de concessão do município" },
    contractedDemand: { value: "Não se aplica (grupo B)", status: "estimated", source: "Grupo tarifário B3 de referência" },
    networkCapacity: { value: null, status: "unknown", source: NETWORK_CAPACITY_SOURCE },
  },
  technology_use: {
    spots: { value: 6, status: "declared", source: FORM },
    openingHours: { value: "24 horas", status: "declared", source: FORM },
    dwellTime: { value: "Mais de 8 horas", status: "declared", source: FORM },
    compatibleCharging: { value: "AC (permanência longa)", status: "estimated", source: "Estimativa da Elyo pela permanência média" },
    floorType: { value: "Asfalto", status: "documented", source: PHOTOS },
    spotCover: { value: "2 de 6 vagas cobertas", status: "documented", source: PHOTOS },
  },
  operational_risk: {
    siteSecurity: { value: true, status: "declared", source: FORM },
    lighting: { value: true, status: "documented", source: PHOTOS },
    theftHistory: { value: false, status: "declared", source: FORM },
    accessControl: { value: true, status: "declared", source: FORM },
    photos: { value: "Vagas e acesso (falta o quadro de energia)", status: "documented", source: PHOTOS },
  },
  commercial_readiness: {
    ownerInterest: { value: true, status: "declared", source: FORM },
    lgpdConsent: { value: true, status: "documented", source: "Termo aceito no formulário" },
    decisionMaker: { value: "Proprietário do hotel", status: "declared", source: FORM },
    ownerAuthorization: { value: true, status: "declared", source: FORM },
    revenueModel: { value: "Aluguel do espaço", status: "declared", source: FORM },
  },
  operator_fit: {
    fitPower: { value: null, status: "unknown", source: null },
    fitRegion: { value: true, status: "declared", source: "Critério do operador: região Recife" },
    fitHours: { value: true, status: "declared", source: "Critério do operador: funcionamento 24 horas" },
    fitSecurity: { value: true, status: "declared", source: "Critério do operador: vigilância ou controle de acesso" },
    chargerType: { value: "AC", status: "declared", source: "Ficha do operador" },
    fitSiteType: { value: true, status: "declared", source: "Critério do operador: hotel ou pousada" },
    fitMinSpots: { value: true, status: "declared", source: "Critério do operador: mínimo de 4 vagas" },
    fitChargerDwell: { value: true, status: "estimated", source: "Critério do operador: AC para permanência longa" },
  },
};

export const sampleEstablishment = {
  name: "Hotel Maré Mansa (fictício)",
  passport: samplePassport,
  updatedAt: "2026-12-01T15:00:00Z",
  verifiedBy: "Equipe Elyo",
};
