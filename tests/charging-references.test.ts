import { describe, expect, it } from "vitest";
import { crawlChargingReferences } from "@/lib/crawl-charging-references";
import { defaultAssumptions } from "@/lib/defaults";
import { compareScales } from "@/lib/results";

function html(body: string, status = 200) {
  return new Response(body, { status, headers: { "Content-Type": "text/html" } });
}

function vattsPage(price: string) {
  return html(`
    <script>O kWh sai por R$ 0,01</script>
    <h2>Quem pode usar e quanto custa</h2>
    <p>Aberto ao público. O kWh sai por <strong>R$&nbsp;${price}</strong>.</p>
    <p>Atualizado em 27/09/2026.</p>
    <h2>Outros eletropostos</h2><p>R$ 9,00/kWh</p>`);
}

describe("charging price crawler", () => {
  it("follows eligible local links, confirms the price on each page and reports partial failure", async () => {
    const request: typeof fetch = async (input) => {
      const url = new URL(String(input));
      switch (url.pathname) {
        case "/eletropostos/pe/recife/":
          return html(`
            <li><a href="/eletropostos/pe/recife/extra/">Ponto Extra</a> — Tipo 2 · R$ 2,40/kWh · lenta</li>
            <li><a href="/eletropostos/pe/recife/rapida/">Rápida</a> — CCS2 · R$ 1,99/kWh · rápida</li>
            <li><a href="https://other.example/eletropostos/pe/recife/falso/">Outro domínio</a> — Tipo 2 · R$ 1,99/kWh · lenta</li>`);
        case "/eletropostos/pe/recife/veneza-jato/":
          return vattsPage("1,50");
        case "/eletropostos/pe/recife/extra/":
          return vattsPage("2,60");
        case "/eletropostos/pe/recife/kgmlan-recife/":
          return html("<h2>Outros eletropostos</h2>R$ 2,00/kWh");
        case "/p/espinheiro-recarga-2-recife-pe-hoqi2ukc":
          return html("<div>Preço</div><div>R$ 1,59/kWh</div><div>Taxa de ativação</div><div>R$ 1,99</div>");
        default:
          throw new Error("URL inesperada");
      }
    };

    const report = await crawlChargingReferences(request);
    expect(report.unavailable).toEqual(["Kgmlan Recife"]);
    expect(report.references.map(({ id, pricePerKwh, activationFee, publishedDate }) =>
      ({ id, pricePerKwh, activationFee, publishedDate }))).toEqual([
      { id: "veneza-jato", pricePerKwh: 1.5, activationFee: null, publishedDate: "27/09/2026" },
      { id: "extra", pricePerKwh: 2.6, activationFee: null, publishedDate: "27/09/2026" },
      { id: "espinheiro-recarga-2", pricePerKwh: 1.59, activationFee: 1.99, publishedDate: null },
    ]);
  });

  it("keeps the configured stations available when the directory is offline", async () => {
    const request: typeof fetch = async (input) => String(input).endsWith("-recife/")
      ? vattsPage("2,00")
      : html("", 503);
    const report = await crawlChargingReferences(request);
    expect(report.references.map((entry) => entry.id)).toEqual(["kgmlan-recife"]);
    expect(report.unavailable).toEqual(["Veneza Jato", "Espinheiro Recarga 2"]);
  });

  it("counts the activation fee once per session in the projection and return target", () => {
    const comparison = {
      ...defaultAssumptions,
      plugInVisitsPerDay: 10,
      totalKw: 14,
      budget: 30_000,
      usableSpots: 2,
      targetMonths: 36,
    };
    const [base] = compareScales(comparison);
    const [withFee] = compareScales({ ...comparison, activationFee: 1.99 });
    expect(withFee.scenarios[1].evaluation.result?.monthlyBalance).toBeCloseTo(346 + 90 * 1.99);
    expect(withFee.requiredSessionsPerMonth).toBeLessThan(base.requiredSessionsPerMonth!);
  });
});
