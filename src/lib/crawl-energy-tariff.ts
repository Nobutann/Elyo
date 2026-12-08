import { execFile } from "node:child_process";
import { mkdtemp, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { promisify } from "node:util";
import type { EnergyTariff } from "./energy-tariff";
import { fetchPublicResource } from "./public-resource";

const tariffDirectory = "https://www.neoenergia.com/web/pernambuco/sua-casa/composicao-tarifaria";
const recifeDate = new Intl.DateTimeFormat("sv-SE", { timeZone: "America/Recife" });

export function tariffDate(date: Date): string {
  return recifeDate.format(date);
}

function findTariffUrl(html: string): string {
  const anchors = html.matchAll(/<a\b[^>]*?\s+href\s*=\s*["']([^"']+)["'][^>]*>([\s\S]*?)<\/a\s*>/gi);
  for (const [, href, label] of anchors) {
    if (!/^Tarifas Clientes Baixa Tens(?:ão|&atilde;o)$/i.test(label.replace(/<[^>]*>/g, "").trim())) continue;
    const url = new URL(href, tariffDirectory);
    if (url.origin === new URL(tariffDirectory).origin &&
        /^\/documents\/d\/pernambuco\/[a-z0-9_-]+$/i.test(url.pathname)) {
      return url.href;
    }
  }
  throw new Error("Tabela de baixa tensão não encontrada");
}

function isoDate(date: string): string {
  return date.split("/").reverse().join("-");
}

function readCommercialTariff(text: string) {
  const validity = text.match(/Vigência:\s*(\d{2}\/\d{2}\/\d{4})\s+a\s+(\d{2}\/\d{2}\/\d{4})/i);
  const row = text.match(/^\s*B3\s*[-–]\s*Comercial[^\n]*\n[ \t]*Consumo Ativo[ \t]+(\d+,\d+)[ \t]+(\d+,\d+)[ \t]+(\d+,\d+)[ \t]*$/im);
  if (!validity || !row || !/TUSD\s*\(R\$\/kWh\)\s+TE\s*\(R\$\/kWh\)/i.test(text)) {
    throw new Error("Tarifa B3 convencional não encontrada na tabela");
  }
  const [tusdPerKwh, tePerKwh, ratePerKwh] = row.slice(1).map((value) => Number(value.replace(",", ".")));
  if (!Number.isFinite(ratePerKwh) || ratePerKwh <= 0 || Math.abs(tusdPerKwh + tePerKwh - ratePerKwh) > 0.00001) {
    throw new Error("Valores de tarifa inconsistentes");
  }
  return {
    validFrom: isoDate(validity[1]),
    validUntil: isoDate(validity[2]),
    tusdPerKwh,
    tePerKwh,
    ratePerKwh,
  };
}

async function pdfToText(pdf: Uint8Array): Promise<string> {
  const directory = await mkdtemp(join(tmpdir(), "elyo-tariff-"));
  try {
    const path = join(directory, "tariff.pdf");
    await writeFile(path, pdf);
    const { stdout } = await promisify(execFile)("pdftotext", ["-layout", "-nopgbrk", path, "-"], {
      timeout: 5_000,
      maxBuffer: 1_000_000,
    });
    return stdout;
  } finally {
    await rm(directory, { recursive: true, force: true });
  }
}

export async function crawlEnergyTariff(
  request: typeof fetch = fetch,
  now = new Date(),
  extractText = pdfToText,
): Promise<EnergyTariff> {
  const directory = await fetchPublicResource(tariffDirectory, "text/html", request);
  const url = findTariffUrl(new TextDecoder().decode(directory));
  const pdf = await fetchPublicResource(url, "application/pdf", request);
  const tariff = readCommercialTariff(await extractText(pdf));
  const today = tariffDate(now);
  if (today < tariff.validFrom || today > tariff.validUntil) {
    throw new Error("Tabela fora da vigência");
  }
  return { ...tariff, url, collectedAt: now.toISOString() };
}
