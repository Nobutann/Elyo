import type { Passport } from "@/lib/passport";

// Dados fictícios, só para demonstração da tela
export const samplePassport: Passport = {
  territorial: {
    neighborhood: { value: "Boa Viagem", status: "declared", source: "Formulário do estabelecimento" },
    city: { value: "Recife/PE", status: "declared", source: "Formulário do estabelecimento" },
  },
  technical_energy: {
    invoice: { value: null, status: "unknown", source: null },
    tariffGroup: { value: "B3", status: "estimated", source: "Tarifa de referência Neoenergia PE" },
    availablePower: { value: null, status: "unknown", source: null },
  },
  technology_use: {
    spots: { value: 6, status: "declared", source: "Formulário do estabelecimento" },
    dwellTime: { value: "Mais de 8 horas", status: "declared", source: "Formulário do estabelecimento" },
    openingHours: { value: "24 horas", status: "declared", source: "Formulário do estabelecimento" },
  },
  operational_risk: {
    siteSecurity: { value: true, status: "declared", source: "Formulário do estabelecimento" },
  },
  commercial_readiness: {
    ownerInterest: { value: true, status: "declared", source: "Formulário do estabelecimento" },
    lgpdConsent: { value: true, status: "documented", source: "Termo assinado" },
  },
  operator_fit: {},
};