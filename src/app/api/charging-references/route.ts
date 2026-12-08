import type { ChargingReferenceReport } from "@/lib/charging-references";
import { crawlChargingReferences } from "@/lib/crawl-charging-references";

let cached: { report: ChargingReferenceReport; expiresAt: number } | undefined;
let pending: Promise<ChargingReferenceReport> | undefined;

export const dynamic = "force-dynamic";

export async function GET() {
  if (!cached || cached.expiresAt <= Date.now()) {
    pending ??= crawlChargingReferences()
      .then((report) => {
        const ttl = report.references.length > 0 ? 60 * 60_000 : 60_000;
        cached = { report, expiresAt: Date.now() + ttl };
        return report;
      })
      .finally(() => { pending = undefined; });
    return Response.json(await pending);
  }
  return Response.json(cached.report);
}
