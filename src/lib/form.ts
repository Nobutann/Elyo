export type ParsedField =
  | { status: "empty" }
  | { status: "invalid" }
  | { status: "ok"; value: number };

export function parseNumberField(raw: string): ParsedField {
  let text = raw.trim().replace(/\s/g, "");
  if (text === "") return { status: "empty" };

  // Com vírgula, o ponto é separador de milhar. Sem vírgula, o ponto é decimal.
  if (text.includes(",")) {
    text = text.replace(/\./g, "").replace(",", ".");
  }

  if (!/^-?\d+(\.\d+)?$/.test(text)) return { status: "invalid" };
  return { status: "ok", value: Number(text) };
}