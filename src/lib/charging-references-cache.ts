import type { ChargingReferenceReport } from "@/lib/charging-references";
import { crawlChargingReferences } from "@/lib/crawl-charging-references";

let cached: { report: ChargingReferenceReport; expiresAt: number } | undefined;
let pending: Promise<ChargingReferenceReport> | undefined;

export async function getChargingReferences(): Promise<ChargingReferenceReport> {
  if (cached && cached.expiresAt > Date.now()) return cached.report;
  pending ??= crawlChargingReferences()
    .then((report) => {
      const ttl = report.references.length > 0 ? 60 * 60_000 : 60_000;
      cached = { report, expiresAt: Date.now() + ttl };
      return report;
    })
    .finally(() => {
      pending = undefined;
    });
  return pending;
}
