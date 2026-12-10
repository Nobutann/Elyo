import { applyPassportUpdate } from "@/lib/passport-update";
import { createServerSupabase } from "@/lib/supabase";
import { getTeamUser } from "@/lib/team-session";

export async function PATCH(
  request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  if (!(await getTeamUser())) {
    return Response.json({ error: "unauthorized" }, { status: 401 });
  }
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

  const passport = applyPassportUpdate(
    current.data.passport,
    await request.json().catch(() => null),
  );
  if (!passport) return Response.json({ error: "invalid_body" }, { status: 400 });

  const { error } = await supabase
    .from("establishments")
    .update({ passport })
    .eq("id", id);
  if (error) {
    console.error(error);
    return Response.json({ error: "save_failed" }, { status: 500 });
  }

  return Response.json({});
}