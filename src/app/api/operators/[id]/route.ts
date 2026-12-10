import { createServerSupabase } from "@/lib/supabase";

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const { id } = await params;
  const { data, error } = await createServerSupabase()
    .from("operators")
    .select("id, name, criteria")
    .eq("id", id)
    .maybeSingle();
  // 22P02: o id não é um uuid
  if (error && error.code !== "22P02") {
    console.error(error);
    return Response.json({ error: "load_failed" }, { status: 500 });
  }
  if (!data) return Response.json({ error: "not_found" }, { status: 404 });
  return Response.json({ operator: data });
}
