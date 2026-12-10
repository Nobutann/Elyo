import { validateEstablishment } from "@/lib/establishment";
import { readEstablishmentForm } from "@/lib/establishment-body";
import { previewLetter, toPreview } from "@/lib/preview";
import { createServerSupabase } from "@/lib/supabase";

export async function POST(request: Request) {
  const form = readEstablishmentForm(await request.json().catch(() => null));
  if (!form) return Response.json({ error: "invalid_body" }, { status: 400 });

  const result = validateEstablishment(form);
  if (!result.ok) {
    return Response.json({ errors: result.errors }, { status: 422 });
  }

  const { data, error } = await createServerSupabase()
    .from("establishments")
    .insert(result.value)
    .select("id")
    .single();

  if (error) {
    console.error(error);
    return Response.json({ error: "save_failed" }, { status: 500 });
  }

  return Response.json({ id: data.id }, { status: 201 });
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
