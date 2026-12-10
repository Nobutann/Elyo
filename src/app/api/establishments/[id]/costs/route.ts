import { parseCostEntry } from "@/lib/passport-costs";
import { createServerSupabase } from "@/lib/supabase";
import { getTeamUser } from "@/lib/team-session";

export async function POST(
  request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const user = await getTeamUser();
  if (!user) return Response.json({ error: "unauthorized" }, { status: 401 });
  const { id } = await params;

  const entry = parseCostEntry(await request.json().catch(() => null));
  if (!entry.ok) return Response.json({ error: "invalid_body" }, { status: 400 });

  const { error } = await createServerSupabase()
    .from("passport_costs")
    .insert({
      establishment_id: id,
      ...entry.value,
      recorded_by: user.id,
      recorded_by_email: user.email,
    });
  if (error) {
    console.error(error);
    // 23503: o local não existe; 22P02: o id não é um uuid
    const missing = error.code === "23503" || error.code === "22P02";
    return Response.json(
      { error: missing ? "not_found" : "save_failed" },
      { status: missing ? 404 : 500 },
    );
  }

  return Response.json({}, { status: 201 });
}
