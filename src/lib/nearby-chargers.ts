import type { ChargingReferenceReport } from "@/lib/charging-references";
import type { DataPoint } from "@/lib/passport";

const unknownPoint: DataPoint = { value: null, status: "unknown", source: null };

// Os eletropostos de referência são todos publicados em Recife
export function nearbyChargersPoint(
  city: string | null,
  report: ChargingReferenceReport | null,
  today: Date,
): DataPoint {
  const count = report?.references.length ?? 0;
  if (city !== "Recife" || !report || count === 0) return unknownPoint;

  const publishers = [...new Set(report.references.map((reference) => reference.publisher))];
  const date = today.toLocaleDateString("pt-BR", { timeZone: "America/Recife" });
  return {
    value:
      count === 1
        ? "1 eletroposto público publicado em Recife"
        : `${count} eletropostos públicos publicados em Recife`,
    status: "estimated",
    source: `Mapa público de eletropostos (${publishers.join(" e ")}), consultado em ${date}`,
  };
}
