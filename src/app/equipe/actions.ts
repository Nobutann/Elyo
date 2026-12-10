"use server";

import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { createServerSupabase } from "@/lib/supabase";
import { parseLoginForm } from "@/lib/team-login";
import { TEAM_COOKIE } from "@/lib/team-session";

export type LoginState = { error: string };

export async function login(
  _previous: LoginState,
  formData: FormData,
): Promise<LoginState> {
  const input = parseLoginForm({
    email: formData.get("email"),
    password: formData.get("password"),
  });
  if (!input.ok) return { error: input.error };

  const { data, error } = await createServerSupabase().auth.signInWithPassword({
    email: input.email,
    password: input.password,
  });
  if (error || !data.session) return { error: "E-mail ou senha incorretos." };

  (await cookies()).set(TEAM_COOKIE, data.session.access_token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: data.session.expires_in,
  });
  redirect("/equipe");
}

export async function logout() {
  (await cookies()).delete(TEAM_COOKIE);
  redirect("/equipe/login");
}
