import { applyPassportUpdate } from "@/lib/passport-update";
import { createServerSupabase } from "@/lib/supabase";
import { getTeamUser } from "@/lib/team-session";

export async function PATCH(
  request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const user = await getTeamUser();
  if (!user) return Response.json({ error: "unauthorized" }, { status: 401 });
  const { id } = await params;
  const supabase = createServerSupabase();

  const current = await supabase
    .from("establishments")
    .select("passport")
    .eq("id", id)
    .maybeSingle();
  if (!current.data) {
    return Response.json({ error: "not_found" }, { status: 404 });
  }

  const result = applyPassportUpdate(
    current.data.passport,
    await request.json().catch(() => null),
  );
  if (!result) return Response.json({ error: "invalid_body" }, { status: 400 });

  const { error } = await supabase
    .from("establishments")
    .update({ passport: result.passport })
    .eq("id", id);
  if (error) {
    console.error(error);
    return Response.json({ error: "save_failed" }, { status: 500 });
  }

  const { previous, next, dimension, field } = result.change;
  const history = await supabase.from("passport_history").insert({
    establishment_id: id,
    dimension,
    field,
    previous_value: previous.value,
    previous_status: previous.status,
    previous_source: previous.source,
    new_value: next.value,
    new_status: next.status,
    new_source: next.source,
    document_type: next.documentType ?? null,
    changed_by: user.id,
    changed_by_email: user.email,
  });
  if (history.error) {
    console.error(history.error);
    return Response.json({ error: "history_failed" }, { status: 500 });
  }

  return Response.json({});
}
