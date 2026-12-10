import { isOperatorKeyValid } from "@/lib/operator-key";
import { createServerSupabase } from "@/lib/supabase";

export const dynamic = "force-dynamic";

export async function GET(
  request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const { id } = await params;
  const accessKey = request.headers.get("x-operator-key") ?? "";
  if (!(await isOperatorKeyValid(id, accessKey))) {
    return Response.json({ error: "forbidden" }, { status: 403 });
  }

  const { data, error } = await createServerSupabase()
    .from("decisions")
    .select("establishment_id, decision, reason, created_at, access_token")
    .eq("operator_id", id)
    .order("created_at", { ascending: false });
  if (error) {
    console.error(error);
    return Response.json({ error: "load_failed" }, { status: 500 });
  }
  return Response.json({ decisions: data });
}
