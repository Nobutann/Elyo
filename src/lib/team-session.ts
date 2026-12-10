import { cookies } from "next/headers";
import { cache } from "react";
import { createServerSupabase } from "@/lib/supabase";

export const TEAM_COOKIE = "elyo_team_session";

export type TeamUser = { id: string; email: string };

export const getTeamUser = cache(async (): Promise<TeamUser | null> => {
  const token = (await cookies()).get(TEAM_COOKIE)?.value;
  if (!token) return null;
  const { data, error } = await createServerSupabase().auth.getUser(token);
  if (error || !data.user) return null;
  return { id: data.user.id, email: data.user.email ?? "" };
});
