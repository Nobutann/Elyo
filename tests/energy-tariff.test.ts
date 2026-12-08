import { describe, expect, it, vi } from "vitest";
import { crawlEnergyTariff } from "@/lib/crawl-energy-tariff";
import { validateInput } from "@/lib/validate";

const documentUrl = "https://www.neoenergia.com/documents/d/pernambuco/grupo-b?download=true";
const validDay = new Date("2026-12-08T12:00:00Z");
const tariffText = `
Vigência: 11/11/2026 a 28/04/2027
Descrição                                      TUSD (R$/kWh)         TE (R$/kWh)      Tarifa
B1 - Residencial
 Consumo Ativo                                   0,41000000          0,30000000      0,71000000
B3 - Comercial, Serviços e Outras atividades
 Consumo Ativo                                   0,53613000          0,30765000      0,84378000
 SCEE - Consumo Ativo                            0,53613000          0,03905000      0,57518000
`;

function mockRequest(href = documentUrl) {
  return vi.fn<typeof fetch>(async (url) => {
    if (String(url).endsWith("/composicao-tarifaria")) {
      return new Response(`<a href="${href}">Tarifas Clientes Baixa Tensão</a>`, {
        headers: { "content-type": "text/html" },
      });
    }
    return new Response("%PDF-1.7", { headers: { "content-type": "application/pdf" } });
  });
}

describe("energy tariff crawler", () => {
  it("follows the official link and extracts the conventional B3 row", async () => {
    const request = mockRequest();
    const tariff = await crawlEnergyTariff(request, validDay, async () => tariffText);
    expect(request.mock.calls[1][0]).toBe(documentUrl);
    expect(tariff).toMatchObject({
      url: documentUrl,
      ratePerKwh: 0.84378,
      tusdPerKwh: 0.53613,
      tePerKwh: 0.30765,
      validFrom: "2026-11-11",
      validUntil: "2027-04-28",
    });
  });

  it("refuses a document outside its validity period", async () => {
    await expect(crawlEnergyTariff(
      mockRequest(),
      new Date("2027-04-29T12:00:00Z"),
      async () => tariffText,
    )).rejects.toThrow("fora da vigência");
  });

  it("keeps document downloads on the official Pernambuco site", async () => {
    const request = mockRequest("https://example.com/documents/d/pernambuco/grupo-b");
    await expect(crawlEnergyTariff(request, validDay, async () => tariffText))
      .rejects.toThrow("não encontrada");
    expect(request).toHaveBeenCalledTimes(1);
  });

  it("keeps the precision of a tariff and leaves extras editable", () => {
    const result = validateInput({
      usableSpots: "2",
      budget: "30000",
      targetMonths: "36",
      plugInVisitsPerDay: "",
      totalKw: "",
      energyBasePerKwh: "0,84378",
      energyExtrasPerKwh: "0,10",
    });
    expect(result).toMatchObject({
      ok: true,
      value: { energyCosts: { basePerKwh: 0.84378, extrasPerKwh: 0.1 } },
    });
  });
});
