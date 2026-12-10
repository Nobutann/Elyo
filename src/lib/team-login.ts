export type LoginInput =
  | { ok: true; email: string; password: string }
  | { ok: false; error: string };

export function parseLoginForm(input: {
  email: unknown;
  password: unknown;
}): LoginInput {
  const email = typeof input.email === "string" ? input.email.trim() : "";
  const password = typeof input.password === "string" ? input.password : "";
  if (!email.includes("@") || !password) {
    return { ok: false, error: "Informe e-mail e senha." };
  }
  return { ok: true, email, password };
}
