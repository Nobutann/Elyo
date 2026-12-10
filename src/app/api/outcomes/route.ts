import { parseOutcome } from "@/lib/outcome";
import { createServerSupabase } from "@/lib/supabase";
import { getTeamUser } from "@/lib/team-session";

export const dynamic = "force-dynamic";

export async function GET() {
  if (!(await getTeamUser())) {
    return Response.json({ error: "unauthorized" }, { status: 401 });
  }
  const { data, error } = await createServerSupabase()
    .from("outcomes")
    .select("id, operator, decision, reason, establishments(name)")
    .order("created_at", { ascending: false });

  if (error) {
    console.error(error);
    return Response.json({ error: "load_failed" }, { status: 500 });
  }

  return Response.json({ outcomes: data });
}

export async function POST(request: Request) {
  const outcome = parseOutcome(await request.json().catch(() => null));
  if (!outcome) return Response.json({ error: "invalid_body" }, { status: 400 });

  const { establishmentId, ...fields } = outcome;
  const { error } = await createServerSupabase()
    .from("outcomes")
    .insert({ ...fields, establishment_id: establishmentId });

  if (error) {
    console.error(error);
    return Response.json({ error: "save_failed" }, { status: 500 });
  }

  return Response.json({}, { status: 201 });
}