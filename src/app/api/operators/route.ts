import { readOperatorCriteriaForm, validateOperatorCriteria } from "@/lib/operator-criteria";
import { createSecret } from "@/lib/secret";
import { createServerSupabase } from "@/lib/supabase";

export const dynamic = "force-dynamic";

export async function GET() {
  const { data, error } = await createServerSupabase()
    .from("operators")
    .select("id, name")
    .order("name");
  if (error) {
    console.error(error);
    return Response.json({ error: "load_failed" }, { status: 500 });
  }
  return Response.json({ operators: data });
}

export async function POST(request: Request) {
  const form = readOperatorCriteriaForm(await request.json().catch(() => null));
  if (!form) return Response.json({ error: "invalid_body" }, { status: 400 });

  const result = validateOperatorCriteria(form);
  if (!result.ok) return Response.json({ errors: result.errors }, { status: 422 });

  const accessKey = createSecret();
  const { data, error } = await createServerSupabase()
    .from("operators")
    .insert({ name: result.value.name, criteria: result.value, access_key: accessKey })
    .select("id")
    .single();
  if (error) {
    console.error(error);
    return Response.json({ error: "save_failed" }, { status: 500 });
  }
  return Response.json({ id: data.id, accessKey }, { status: 201 });
}
