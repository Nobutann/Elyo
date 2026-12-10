import { describe, expect, it } from "vitest";
import { parseLoginForm } from "@/lib/team-login";

describe("parseLoginForm", () => {
  it("aceita e-mail e senha preenchidos", () => {
    expect(parseLoginForm({ email: " equipe@exemplo.com ", password: "segredo" })).toEqual({
      ok: true,
      email: "equipe@exemplo.com",
      password: "segredo",
    });
  });

  it("recusa e-mail sem @ ou senha vazia", () => {
    for (const input of [
      { email: "equipe", password: "x" },
      { email: "equipe@exemplo.com", password: "" },
      { email: null, password: null },
    ]) {
      expect(parseLoginForm(input)).toEqual({
        ok: false,
        error: "Informe e-mail e senha.",
      });
    }
  });
});
