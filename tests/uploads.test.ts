import { describe, expect, it } from "vitest";
import { samplePassport } from "@/lib/passport-sample";
import { MAX_FILE_BYTES, markFilesReceived, validateUpload } from "@/lib/uploads";

const pdf = new Uint8Array([0x25, 0x50, 0x44, 0x46, 0x2d, 0x31]);
const jpeg = new Uint8Array([0xff, 0xd8, 0xff, 0xe0, 0, 0]);
const png = new Uint8Array([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
const webp = new Uint8Array([0x52, 0x49, 0x46, 0x46, 0, 0, 0, 0, 0x57, 0x45, 0x42, 0x50]);
const exe = new Uint8Array([0x4d, 0x5a, 0x90, 0x00]);

describe("validateUpload", () => {
  it("aceita fatura em PDF ou foto e identifica o tipo pelo conteúdo", () => {
    expect(validateUpload({ kind: "invoice", size: 1000, head: pdf })).toEqual({
      ok: true,
      contentType: "application/pdf",
      extension: "pdf",
    });
    expect(validateUpload({ kind: "invoice", size: 1000, head: jpeg })).toMatchObject({
      ok: true,
      extension: "jpg",
    });
  });

  it("aceita fotos JPEG, PNG e WEBP, mas não PDF", () => {
    for (const head of [jpeg, png, webp]) {
      expect(validateUpload({ kind: "photo", size: 1000, head }).ok).toBe(true);
    }
    expect(validateUpload({ kind: "photo", size: 1000, head: pdf }).ok).toBe(false);
  });

  it("recusa conteúdo de outro tipo, arquivo vazio ou grande demais", () => {
    expect(validateUpload({ kind: "invoice", size: 1000, head: exe }).ok).toBe(false);
    expect(validateUpload({ kind: "invoice", size: 0, head: pdf }).ok).toBe(false);
    expect(validateUpload({ kind: "invoice", size: MAX_FILE_BYTES, head: pdf }).ok).toBe(true);
    expect(validateUpload({ kind: "invoice", size: MAX_FILE_BYTES + 1, head: pdf }).ok).toBe(false);
  });

  it("recusa tipo de envio desconhecido", () => {
    expect(validateUpload({ kind: "contract", size: 10, head: pdf }).ok).toBe(false);
  });
});

describe("markFilesReceived", () => {
  it("marca só a fatura como documentada", () => {
    const passport = markFilesReceived(samplePassport, "invoice", 1);
    expect(passport.technical_energy.invoice).toEqual({
      value: "Arquivo recebido",
      status: "documented",
      source: "Arquivo enviado pelo estabelecimento",
      documentType: "invoice",
    });
    expect(passport.technical_energy.tariffGroup).toEqual(samplePassport.technical_energy.tariffGroup);
  });

  it("conta as fotos recebidas", () => {
    expect(markFilesReceived(samplePassport, "photo", 1).operational_risk.photos.value).toBe(
      "1 foto recebida",
    );
    expect(markFilesReceived(samplePassport, "photo", 3).operational_risk.photos).toMatchObject({
      value: "3 fotos recebidas",
      status: "documented",
      documentType: "photo",
    });
  });
});
