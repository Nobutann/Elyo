import { normalizePassport, type Passport } from "@/lib/passport";

export const MAX_FILE_BYTES = 4 * 1024 * 1024;

export const uploadKinds = ["invoice", "photo"] as const;
export type UploadKind = (typeof uploadKinds)[number];

type Format = { contentType: string; extension: string; matches: (head: Uint8Array) => boolean };

const startsWith = (head: Uint8Array, bytes: number[], offset = 0) =>
  bytes.every((byte, index) => head[offset + index] === byte);

const formats: Record<string, Format> = {
  pdf: { contentType: "application/pdf", extension: "pdf", matches: (h) => startsWith(h, [0x25, 0x50, 0x44, 0x46]) },
  jpeg: { contentType: "image/jpeg", extension: "jpg", matches: (h) => startsWith(h, [0xff, 0xd8, 0xff]) },
  png: { contentType: "image/png", extension: "png", matches: (h) => startsWith(h, [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]) },
  webp: {
    contentType: "image/webp",
    extension: "webp",
    matches: (h) => startsWith(h, [0x52, 0x49, 0x46, 0x46]) && startsWith(h, [0x57, 0x45, 0x42, 0x50], 8),
  },
};

const allowed: Record<UploadKind, string[]> = {
  invoice: ["pdf", "jpeg", "png", "webp"],
  photo: ["jpeg", "png", "webp"],
};

export type UploadCheck =
  | { ok: true; contentType: string; extension: string }
  | { ok: false; error: string };

export function validateUpload(file: { kind: string; size: number; head: Uint8Array }): UploadCheck {
  if (!(uploadKinds as readonly string[]).includes(file.kind)) {
    return { ok: false, error: "Tipo de envio desconhecido." };
  }
  if (file.size <= 0 || file.size > MAX_FILE_BYTES) {
    return { ok: false, error: "O arquivo deve ter até 4 MB." };
  }
  const format = allowed[file.kind as UploadKind]
    .map((key) => formats[key])
    .find((candidate) => candidate.matches(file.head));
  if (!format) {
    return {
      ok: false,
      error: file.kind === "invoice" ? "Envie a fatura em PDF ou foto." : "Envie a foto em JPEG, PNG ou WEBP.",
    };
  }
  return { ok: true, contentType: format.contentType, extension: format.extension };
}

const SOURCE = "Arquivo enviado pelo estabelecimento";

export function markFilesReceived(stored: Passport, kind: UploadKind, count: number): Passport {
  const passport = normalizePassport(stored);
  if (kind === "invoice") {
    return {
      ...passport,
      technical_energy: {
        ...passport.technical_energy,
        invoice: { value: "Arquivo recebido", status: "documented", source: SOURCE, documentType: "invoice" },
      },
    };
  }
  return {
    ...passport,
    operational_risk: {
      ...passport.operational_risk,
      photos: {
        value: count === 1 ? "1 foto recebida" : `${count} fotos recebidas`,
        status: "documented",
        source: SOURCE,
        documentType: "photo",
      },
    },
  };
}

export const FILES_BUCKET = "establishment-files";
export const MAX_FILES_PER_ESTABLISHMENT = 10;
