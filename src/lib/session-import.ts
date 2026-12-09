import { parseNumberField } from "./form";
import { validMonth } from "./operations";

export const sessionColumns = ["id", "ponto", "inicio", "fim", "kwh", "receita_bruta", "taxas", "estornos", "status"] as const;
const statuses = ["repassado", "a_receber", "estornado", "cancelado"];

export type SessionImport = {
  filename: string;
  uniqueSessions: number;
  duplicates: number;
  sessions: number;
  soldKwh: number;
  pendingReceipts: number;
  transactionFees: number;
  refunds: number;
};

function csvRows(text: string): string[][] {
  const content = text.replace(/^\uFEFF/, "");
  const delimiter = content.split(/\r?\n/, 1)[0].includes(";") ? ";" : ",";
  const rows: string[][] = [];
  let row: string[] = [];
  let field = "";
  let quoted = false;
  let closed = false;

  function endField() {
    row.push(field.trim());
    field = "";
    closed = false;
  }

  function endRow() {
    endField();
    if (row.some(Boolean)) rows.push(row);
    row = [];
  }

  for (let index = 0; index < content.length; index += 1) {
    const character = content[index];
    if (quoted) {
      if (character === '"' && content[index + 1] === '"') {
        field += '"';
        index += 1;
      } else if (character === '"') {
        quoted = false;
        closed = true;
      } else {
        field += character;
      }
    } else if (character === delimiter) {
      endField();
    } else if (character === "\n" || character === "\r") {
      if (character === "\r" && content[index + 1] === "\n") index += 1;
      endRow();
    } else if (character === '"' && !field && !closed) {
      quoted = true;
    } else if (character === '"' || (closed && character !== " ")) {
      throw new Error("O CSV contém um campo com aspas inválidas.");
    } else if (!closed) {
      field += character;
    }
  }
  if (quoted) throw new Error("O CSV contém um campo com aspas abertas.");
  endRow();
  return rows;
}

function timestamp(value: string): number {
  if (!/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}/.test(value)) return NaN;
  const day = new Date(value.slice(0, 10) + "T00:00:00Z");
  if (!Number.isFinite(day.getTime()) || day.toISOString().slice(0, 10) !== value.slice(0, 10)) return NaN;
  return Date.parse(value);
}

function nonnegative(value: string, line: number, field: string): number {
  const parsed = parseNumberField(value);
  if (parsed.status !== "ok" || !Number.isFinite(parsed.value) || parsed.value < 0) {
    throw new Error(`Revise “${field}” no registro ${line} do CSV.`);
  }
  return parsed.value;
}

export function importSessions(text: string, filename: string, month: string): SessionImport {
  if (!validMonth(month)) throw new Error("Informe o mês antes de importar o CSV.");
  const [header, ...rows] = csvRows(text);
  const columns = sessionColumns.map((column) => header?.indexOf(column) ?? -1);
  if (!header || columns.some((index) => index === -1) || new Set(header).size !== header.length) {
    throw new Error("O cabeçalho do CSV precisa incluir as colunas do modelo.");
  }
  if (rows.length === 0) throw new Error("O CSV não contém registros de sessões.");

  const result: SessionImport = {
    filename, uniqueSessions: 0, duplicates: 0, sessions: 0, soldKwh: 0,
    pendingReceipts: 0, transactionFees: 0, refunds: 0,
  };
  const seen = new Map<string, string>();

  rows.forEach((row, index) => {
    const line = index + 1;
    if (row.length !== header.length) throw new Error(`Revise as colunas no registro ${line} do CSV.`);
    const values = columns.map((column) => row[column]);
    const [id, point, opened, closed, kwh, gross, fees, refunds, status] = values;
    const start = timestamp(opened);
    const end = timestamp(closed);
    if (!id || !point || !Number.isFinite(start) || !Number.isFinite(end) || end < start || !statuses.includes(status)) {
      throw new Error(`Revise o identificador, o ponto, as datas ou o status no registro ${line} do CSV.`);
    }
    if (!opened.startsWith(month + "-")) {
      throw new Error(`O registro ${line} foi iniciado fora do mês selecionado.`);
    }

    const contents = JSON.stringify(values);
    if (seen.has(id)) {
      if (seen.get(id) !== contents) throw new Error(`O identificador “${id}” aparece com dados diferentes no CSV.`);
      result.duplicates += 1;
      return;
    }
    seen.set(id, contents);

    const energy = nonnegative(kwh, line, "kwh");
    const revenue = nonnegative(gross, line, "receita_bruta");
    const reversed = nonnegative(refunds, line, "estornos");
    result.transactionFees += nonnegative(fees, line, "taxas");
    result.refunds += reversed;
    const billed = Math.max(0, revenue - reversed);
    if ((status === "repassado" || status === "a_receber") && billed > 0) {
      result.sessions += 1;
      result.soldKwh += energy;
    }
    if (status === "a_receber") result.pendingReceipts += billed;
  });
  if (!Number.isFinite(result.soldKwh + result.pendingReceipts + result.transactionFees + result.refunds)) {
    throw new Error("Os totais importados excedem a faixa numérica suportada.");
  }
  return { ...result, uniqueSessions: seen.size };
}
