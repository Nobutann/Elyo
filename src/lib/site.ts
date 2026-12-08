export const establishmentTypes = {
  parking: "Estacionamento",
  retail: "Loja ou supermercado",
  mall: "Shopping ou centro comercial",
  healthcare: "Hospital ou clínica",
  hospitality: "Hotel ou pousada",
  other: "Outro",
};

export const demandOrigins = {
  measured: "Contagem no local",
  estimated: "Estimativa do estabelecimento",
};

export const powerOrigins = {
  confirmed: "Confirmada em vistoria ou projeto elétrico",
  estimated: "Estimativa do estabelecimento",
};

export const accessConditions = {
  available: "Acesso e circulação disponíveis",
  restricted: "Acesso ou circulação requer ajuste",
};

export type Establishment = {
  city: string;
  state: string;
  type: keyof typeof establishmentTypes | null;
};

export const states = [
  "AC", "AL", "AP", "AM", "BA", "CE", "DF", "ES", "GO", "MA", "MT", "MS",
  "MG", "PA", "PB", "PR", "PE", "PI", "RJ", "RN", "RS", "RO", "RR", "SC",
  "SP", "SE", "TO",
];

export function formatEstablishment(site: Establishment): string {
  return [
    site.city ? `${site.city}/${site.state}` : site.state,
    site.type && establishmentTypes[site.type],
  ].filter(Boolean).join(" · ");
}
