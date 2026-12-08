export type EnergyTariff = {
  url: string;
  validFrom: string;
  validUntil: string;
  collectedAt: string;
  tusdPerKwh: number;
  tePerKwh: number;
  ratePerKwh: number;
};

export type EnergyCosts = {
  basePerKwh: number;
  extrasPerKwh: number;
  reference: EnergyTariff | null;
};

export const formatCostPerKwh = new Intl.NumberFormat("pt-BR", {
  style: "currency",
  currency: "BRL",
  maximumFractionDigits: 8,
});
