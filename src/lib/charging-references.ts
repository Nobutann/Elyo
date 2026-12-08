export type ChargingReference = {
  id: string;
  station: string;
  publisher: string;
  url: string;
  pricePerKwh: number;
  activationFee: number | null;
  collectedAt: string;
  publishedDate: string | null;
};

export type ChargingReferenceReport = {
  references: ChargingReference[];
  unavailable: string[];
};

export type ChargingPricing = {
  pricePerKwh: number;
  activationFee: number;
  reference: ChargingReference | null;
};
