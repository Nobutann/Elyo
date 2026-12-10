import { randomUUID, timingSafeEqual } from "node:crypto";
import { createServerSupabase } from "@/lib/supabase";
import {
  FILES_BUCKET,
  MAX_FILES_PER_ESTABLISHMENT,
  markFilesReceived,
  validateUpload,
  type UploadKind,
} from "@/lib/uploads";

function sameToken(expected: string | null, received: string): boolean {
  if (!expected || !received) return false;
  const a = Buffer.from(expected);
  const b = Buffer.from(received);
  return a.length === b.length && timingSafeEqual(a, b);
}

export async function POST(
  request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const { id } = await params;
  const form = await request.formData().catch(() => null);
  const file = form?.get("file");
  const kind = form?.get("kind");
  const token = form?.get("token");
  if (!(file instanceof File) || typeof kind !== "string" || typeof token !== "string") {
    return Response.json({ error: "invalid_body" }, { status: 400 });
  }

  const supabase = createServerSupabase();
  const current = await supabase
    .from("establishments")
    .select("passport, upload_token")
    .eq("id", id)
    .maybeSingle();
  if (!current.data || !sameToken(current.data.upload_token, token)) {
    return Response.json({ error: "not_found" }, { status: 404 });
  }

  const bytes = new Uint8Array(await file.arrayBuffer());
  const check = validateUpload({ kind, size: bytes.byteLength, head: bytes.subarray(0, 16) });
  if (!check.ok) return Response.json({ error: check.error }, { status: 422 });

  const storage = supabase.storage.from(FILES_BUCKET);
  const listed = await storage.list(id, { limit: 100 });
  if (listed.error) {
    console.error(listed.error);
    return Response.json({ error: "save_failed" }, { status: 500 });
  }
  if (listed.data.length >= MAX_FILES_PER_ESTABLISHMENT) {
    return Response.json({ error: "Limite de arquivos atingido." }, { status: 422 });
  }

  const uploaded = await storage.upload(
    `${id}/${kind}-${randomUUID()}.${check.extension}`,
    bytes,
    { contentType: check.contentType },
  );
  if (uploaded.error) {
    console.error(uploaded.error);
    return Response.json({ error: "save_failed" }, { status: 500 });
  }

  const count = listed.data.filter((object) => object.name.startsWith(`${kind}-`)).length + 1;
  const passport = markFilesReceived(current.data.passport, kind as UploadKind, count);
  const { error } = await supabase.from("establishments").update({ passport }).eq("id", id);
  if (error) {
    console.error(error);
    return Response.json({ error: "save_failed" }, { status: 500 });
  }

  return Response.json({ passport }, { status: 201 });
}
