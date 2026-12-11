import { describe, expect, it } from "vitest";
import { listSavedOperators, operatorStorageKey, readSavedOperator } from "@/lib/operator-storage";

describe("operator-storage", () => {
  it("lê o operador salvo com nome e chave", () => {
    const raw = JSON.stringify({ name: "CPO Fictício", accessKey: "chave" });
    expect(readSavedOperator(raw)).toEqual({ name: "CPO Fictício", accessKey: "chave" });
  });

  it("ignora valor ausente, inválido ou incompleto", () => {
    for (const raw of [null, "", "chave-antiga", "{}", JSON.stringify({ name: "X" })]) {
      expect(readSavedOperator(raw)).toBeNull();
    }
  });

  it("lista só os operadores salvos neste navegador", () => {
    const store: Record<string, string> = {
      [operatorStorageKey("b")]: JSON.stringify({ name: "Beta", accessKey: "k2" }),
      [operatorStorageKey("a")]: JSON.stringify({ name: "Alfa", accessKey: "k1" }),
      "outra-chave": "x",
      [operatorStorageKey("c")]: "quebrado",
    };
    expect(listSavedOperators(Object.keys(store), (key) => store[key] ?? null)).toEqual([
      { id: "a", name: "Alfa", accessKey: "k1" },
      { id: "b", name: "Beta", accessKey: "k2" },
    ]);
  });
});
