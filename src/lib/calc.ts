export type MarginInput = {
  kwhPerSession: number;
  pricePerKwh: number;
  energyCostPerKwh: number;
  variableFeePerKwh: number;
};

export function marginPerSession(input: MarginInput): number {
  const { kwhPerSession, pricePerKwh, energyCostPerKwh, variableFeePerKwh } = input;
  return kwhPerSession * (pricePerKwh - energyCostPerKwh - variableFeePerKwh);
}