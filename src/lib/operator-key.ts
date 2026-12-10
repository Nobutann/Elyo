import { sameSecret } from "@/lib/secret";
import { createServerSupabase } from "@/lib/supabase";

export async function isOperatorKeyValid(operatorId: string, accessKey: string): Promise<boolean> {
  const { data, error } = await createServerSupabase()
    .from("operators")
    .select("access_key")
    .eq("id", operatorId)
    .maybeSingle();
  // 22P02: o id não é um uuid
  if (error && error.code !== "22P02") throw error;
  return sameSecret(data?.access_key, accessKey);
}
