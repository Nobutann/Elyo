import type { EnergyTariff } from "@/lib/energy-tariff";
import { crawlEnergyTariff, tariffDate } from "@/lib/crawl-energy-tariff";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

let cached: { tariff: EnergyTariff | null; expiresAt: number } | undefined;
let pending: Promise<EnergyTariff | null> | undefined;

export async function GET() {
  const now = new Date();
  if (!cached || cached.expiresAt <= now.getTime() ||
      (cached.tariff && cached.tariff.validUntil < tariffDate(now))) {
    pending ??= crawlEnergyTariff(fetch, now)
      .catch(() => null)
      .then((tariff) => {
        cached = { tariff, expiresAt: Date.now() + (tariff ? 60 : 1) * 60_000 };
        return tariff;
      })
      .finally(() => { pending = undefined; });
    const tariff = await pending;
    return Response.json({ tariff }, { status: tariff ? 200 : 503 });
  }
  return Response.json({ tariff: cached.tariff }, { status: cached.tariff ? 200 : 503 });
}
