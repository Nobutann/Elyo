import { randomBytes } from "node:crypto";
import { getChargingReferences } from "@/lib/charging-references-cache";
import { CONSENT_VERSION } from "@/lib/consent";
import { validateEstablishment } from "@/lib/establishment";
import { readEstablishmentForm } from "@/lib/establishment-body";
import { nearbyChargersPoint } from "@/lib/nearby-chargers";
import { previewLetter, toPreview } from "@/lib/preview";
import { createServerSupabase } from "@/lib/supabase";

export async function POST(request: Request) {
  const form = readEstablishmentForm(await request.json().catch(() => null));
  if (!form) return Response.json({ error: "invalid_body" }, { status: 400 });

  const result = validateEstablishment(form);
  if (!result.ok) {
    return Response.json({ errors: result.errors }, { status: 422 });
  }

  const { name, contact } = result.value;
  // A referência de eletropostos é opcional: nunca impede o cadastro
  const references = await Promise.race([
    getChargingReferences().catch(() => null),
    new Promise<null>((resolve) => setTimeout(() => resolve(null), 3_000)),
  ]);
  const passport = {
    ...result.value.passport,
    territorial: {
      ...result.value.passport.territorial,
      nearbyChargers: nearbyChargersPoint(form.city, references, new Date()),
    },
  };
  const uploadToken = randomBytes(32).toString("base64url");
  const supabase = createServerSupabase();

  const { data, error } = await supabase
    .from("establishments")
    .insert({
      name,
      passport,
      consent_at: new Date().toISOString(),
      consent_version: CONSENT_VERSION,
      consent_ip: clientIp(request),
      upload_token: uploadToken,
    })
    .select("id")
    .single();
  if (error) {
    console.error(error);
    return Response.json({ error: "save_failed" }, { status: 500 });
  }

  const saved = await supabase
    .from("contacts")
    .insert({ establishment_id: data.id, ...contact });
  if (saved.error) {
    console.error(saved.error);
    await supabase.from("establishments").delete().eq("id", data.id);
    return Response.json({ error: "save_failed" }, { status: 500 });
  }

  return Response.json({ id: data.id, uploadToken, passport }, { status: 201 });
}

function clientIp(request: Request): string | null {
  const forwarded = request.headers.get("x-forwarded-for")?.split(",")[0]?.trim();
  return forwarded || request.headers.get("x-real-ip");
}

export const dynamic = "force-dynamic";

export async function GET() {
  const { data, error } = await createServerSupabase()
    .from("establishments")
    .select("id, passport")
    .order("created_at", { ascending: false });

  if (error) {
    console.error(error);
    return Response.json({ error: "load_failed" }, { status: 500 });
  }

  return Response.json({
    establishments: data.map((row, index) => ({
      id: row.id,
      letter: previewLetter(index),
      ...toPreview(row.passport),
    })),
  });
}
