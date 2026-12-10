import { parseDecision } from "@/lib/decision";
import { isOperatorKeyValid } from "@/lib/operator-key";
import { createSecret } from "@/lib/secret";
import { createServerSupabase } from "@/lib/supabase";

export async function POST(request: Request) {
  const input = parseDecision(await request.json().catch(() => null));
  if (!input) return Response.json({ error: "invalid_body" }, { status: 400 });
  if (!(await isOperatorKeyValid(input.operatorId, input.accessKey))) {
    return Response.json({ error: "forbidden" }, { status: 403 });
  }

  const advance = input.decision === "advance";
  const accessToken = advance ? createSecret() : null;
  const supabase = createServerSupabase();
  const { error } = await supabase.from("decisions").insert({
    operator_id: input.operatorId,
    establishment_id: input.establishmentId,
    decision: input.decision,
    reason: input.reason,
    accepted_at: advance ? new Date().toISOString() : null,
    access_token: accessToken,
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

  if (!advance) return Response.json({ decision: input.decision }, { status: 201 });

  const [establishment, contact] = await Promise.all([
    supabase.from("establishments").select("name").eq("id", input.establishmentId).single(),
    supabase
      .from("contacts")
      .select("name, role, phone, email")
      .eq("establishment_id", input.establishmentId)
      .maybeSingle(),
  ]);
  if (establishment.error || contact.error) {
    console.error(establishment.error ?? contact.error);
  }

  return Response.json(
    {
      decision: input.decision,
      accessToken,
      name: establishment.data?.name ?? null,
      contact: contact.data ?? null,
    },
    { status: 201 },
  );
}
