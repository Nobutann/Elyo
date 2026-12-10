import type { AccessGrant } from "@/lib/passport-access";
import { createServerSupabase } from "@/lib/supabase";

export async function findAccessGrant(token: string): Promise<AccessGrant | null> {
  const { data, error } = await createServerSupabase()
    .from("decisions")
    .select("establishment_id, decision, accepted_at")
    .eq("access_token", token)
    .maybeSingle();
  if (error) throw error;
  if (!data) return null;
  return {
    establishmentId: data.establishment_id,
    decision: data.decision,
    acceptedAt: data.accepted_at,
  };
}
