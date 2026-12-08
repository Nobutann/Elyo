import type { ChargingReference, ChargingReferenceReport } from "./charging-references";
import { fetchPublicResource } from "./public-resource";

const recifeDirectory = "https://vatts.com.br/eletropostos/pe/recife/";
const extraStationsLimit = 2;
const vattsStations = [
  { id: "veneza-jato", station: "Veneza Jato" },
  { id: "kgmlan-recife", station: "Kgmlan Recife" },
];
const espinheiro = {
  id: "espinheiro-recarga-2",
  station: "Espinheiro Recarga 2",
  publisher: "Seguee",
  url: "https://seguee.com.br/p/espinheiro-recarga-2-recife-pe-hoqi2ukc",
};

type Source = Pick<ChargingReference, "id" | "station" | "publisher" | "url">;

async function fetchHtml(url: string, request: typeof fetch): Promise<string> {
  return new TextDecoder().decode(await fetchPublicResource(url, "text/html", request));
}

function visibleText(html: string): string {
  return html
    .replace(/<(script|style|noscript)\b[^>]*>[\s\S]*?<\/\1\s*>/gi, " ")
    .replace(/<!--[\s\S]*?-->|<[^>]+>/g, " ")
    .replace(/&nbsp;|&#160;/gi, " ")
    .replace(/&#36;|&dollar;/gi, "$$$$")
    .replace(/\s+/g, " ");
}

function readMoney(match: RegExpMatchArray | null): number | null {
  return match ? Number(match[1].replace(",", ".")) : null;
}

function extractTariff(html: string, source: Source) {
  const text = visibleText(html);
  const price = source.publisher === "Vatts"
    ? text.match(/Quem pode usar e quanto custa(?:(?!O kWh|Outros eletropostos|Resumo:).){0,180}O kWh sai por R\$\s*(\d{1,3},\d{2})\b/i)
    : text.match(/\bPreço\s*R\$\s*(\d{1,3},\d{2})\s*\/\s*kWh\b/i);
  const pricePerKwh = readMoney(price);
  if (pricePerKwh === null) throw new Error("Tarifa por kWh não encontrada");

  const activationFee = source.publisher === "Seguee"
    ? readMoney(text.match(/\bTaxa de ativação\s*R\$\s*(\d{1,3},\d{2})\b/i))
    : null;
  const publishedDate = text.match(/Atualizado em (\d{2}\/\d{2}\/\d{4})\b/i)?.[1] ?? null;
  return { pricePerKwh, activationFee, publishedDate };
}

async function findVattsStations(request: typeof fetch): Promise<Source[]> {
  const directory = await fetchHtml(recifeDirectory, request).catch(() => "");
  const sources: Source[] = vattsStations.map((station) => ({
    ...station,
    publisher: "Vatts",
    url: new URL(`${station.id}/`, recifeDirectory).href,
  }));
  const seen = new Set(sources.map(({ id }) => id));
  const items = /<li\b[^>]*>\s*<a\b[^>]*\bhref\s*=\s*["'](?:https:\/\/vatts\.com\.br)?\/eletropostos\/pe\/recife\/([a-z0-9-]+)\/["'][^>]*>([^<]+)<\/a>([^<]*)<\/li>/gi;
  for (const [, id, name, details] of directory.matchAll(items)) {
    if (seen.has(id) || !/\bTipo 2\b/i.test(details) || !/R\$\s*\d+,\d{2}\/kWh.*\blenta\b/i.test(details)) continue;
    seen.add(id);
    sources.push({ id, station: visibleText(name).trim(), publisher: "Vatts", url: new URL(`${id}/`, recifeDirectory).href });
    if (sources.length >= vattsStations.length + extraStationsLimit) break;
  }
  return sources;
}

async function crawlStation(source: Source, request: typeof fetch): Promise<ChargingReference> {
  const html = await fetchHtml(source.url, request);
  return { ...source, ...extractTariff(html, source), collectedAt: new Date().toISOString() };
}

export async function crawlChargingReferences(request: typeof fetch = fetch): Promise<ChargingReferenceReport> {
  const vatts = findVattsStations(request);
  async function read(source: Source) {
    try {
      return { reference: await crawlStation(source, request) };
    } catch {
      return { unavailable: source.station };
    }
  }

  const [vattsResults, segueeResult] = await Promise.all([
    vatts.then((stations) => Promise.all(stations.map(read))),
    read(espinheiro),
  ]);
  const report: ChargingReferenceReport = { references: [], unavailable: [] };
  for (const result of [...vattsResults, segueeResult]) {
    if (result.reference) report.references.push(result.reference);
    else report.unavailable.push(result.unavailable);
  }
  return report;
}
