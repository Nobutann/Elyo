import type { Passport } from "@/lib/passport";
import type { UploadKind } from "@/lib/uploads";

export type UploadOutcome = { ok: true; passport: Passport } | { ok: false; error: string };

export async function uploadEstablishmentFile(
  id: string,
  token: string,
  kind: UploadKind,
  file: File,
): Promise<UploadOutcome> {
  const body = new FormData();
  body.append("kind", kind);
  body.append("token", token);
  body.append("file", file);
  try {
    const response = await fetch(`/api/establishments/${id}/files`, { method: "POST", body });
    const json = await response.json().catch(() => ({}));
    if (!response.ok) {
      const error = typeof json.error === "string" && json.error.includes(" ") ? json.error : "Não foi possível enviar o arquivo.";
      return { ok: false, error: `${file.name}: ${error}` };
    }
    return { ok: true, passport: json.passport };
  } catch {
    return { ok: false, error: `${file.name}: não foi possível enviar o arquivo.` };
  }
}
