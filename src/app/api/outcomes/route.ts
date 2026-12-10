import { parseOutcome } from "@/lib/outcome";
import { createServerSupabase } from "@/lib/supabase";
import { getTeamUser } from "@/lib/team-session";

export async function POST(request: Request) {
  const user = await getTeamUser();
  if (!user) return Response.json({ error: "unauthorized" }, { status: 401 });

  const outcome = parseOutcome(await request.json().catch(() => null));
  if (!outcome) return Response.json({ error: "invalid_body" }, { status: 400 });

  const { error } = await createServerSupabase()
    .from("outcomes")
    .insert({
      establishment_id: outcome.establishmentId,
      operator_id: outcome.operatorId,
      status: outcome.status,
      reason: outcome.reason,
      recorded_by: user.id,
      recorded_by_email: user.email,
    });
  if (error) {
    console.error(error);
    // 23503: local ou operador inexistente; 22P02: id que não é uuid
    const missing = error.code === "23503" || error.code === "22P02";
    return Response.json(
      { error: missing ? "not_found" : "save_failed" },
      { status: missing ? 404 : 500 },
    );
  }

  return Response.json({}, { status: 201 });
}
