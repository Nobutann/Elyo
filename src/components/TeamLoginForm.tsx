"use client";

import { useActionState } from "react";
import { login, type LoginState } from "@/app/equipe/actions";

const controlClass =
  "rounded-lg border border-mist/25 bg-ink px-3 py-2 text-mist outline-none focus:ring-2 focus:ring-brand-orange";

const initialState: LoginState = { error: "" };

export default function TeamLoginForm() {
  const [state, action, pending] = useActionState(login, initialState);

  return (
    <form action={action} className="mt-6 flex max-w-sm flex-col gap-4">
      <div className="flex flex-col gap-1.5">
        <label htmlFor="team-email">E-mail</label>
        <input id="team-email" name="email" type="email" autoComplete="username" required className={controlClass} />
      </div>
      <div className="flex flex-col gap-1.5">
        <label htmlFor="team-password">Senha</label>
        <input id="team-password" name="password" type="password" autoComplete="current-password" required className={controlClass} />
      </div>
      <button
        type="submit"
        disabled={pending}
        className="rounded-lg bg-brand-orange px-6 py-3 font-bold text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-purple"
      >
        Entrar
      </button>
      <p role="status" className="text-red-300">{state.error}</p>
    </form>
  );
}
