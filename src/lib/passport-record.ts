import type { Passport } from "@/lib/passport";
import { createServerSupabase } from "@/lib/supabase";

export type PassportRecord = {
  name: string;
  passport: Passport;
  createdAt: string;
  lastChange: { changedAt: string; changedByEmail: string } | null;
};

export async function loadPassportRecord(id: string): Promise<PassportRecord | null> {
  const supabase = createServerSupabase();
  const { data, error } = await supabase
    .from("establishments")
    .select("name, passport, created_at")
    .eq("id", id)
    .maybeSingle();
  // 22P02: o id da URL não é um uuid
  if (error && error.code !== "22P02") throw error;
  if (!data) return null;

  const history = await supabase
    .from("passport_history")
    .select("changed_at, changed_by_email")
    .eq("establishment_id", id)
    .order("changed_at", { ascending: false })
    .limit(1)
    .maybeSingle();
  if (history.error) throw history.error;

  return {
    name: data.name,
    passport: data.passport,
    createdAt: data.created_at,
    lastChange: history.data && {
      changedAt: history.data.changed_at,
      changedByEmail: history.data.changed_by_email,
    },
  };
}
