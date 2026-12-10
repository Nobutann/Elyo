"use client";

import { useState } from "react";
import EstablishmentFeedback from "@/components/EstablishmentFeedback";
import EstablishmentForm, { type SelectedFiles } from "@/components/EstablishmentForm";
import type { EstablishmentFormValues } from "@/lib/establishment";
import type { Passport } from "@/lib/passport";
import { uploadEstablishmentFile } from "@/lib/upload-client";
import type { UploadKind } from "@/lib/uploads";

type Saved = {
  id: string;
  uploadToken: string;
  name: string;
  passport: Passport;
  messages: string[];
};

export default function EstablishmentRegistration() {
  const [saved, setSaved] = useState<Saved | null>(null);
  const [sending, setSending] = useState(false);
  const [error, setError] = useState("");

  async function handleSubmit(form: EstablishmentFormValues, files: SelectedFiles) {
    setSending(true);
    setError("");
    try {
      const response = await fetch("/api/establishments", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(form),
      });
      if (!response.ok) throw new Error();
      const body = await response.json();
      let passport: Passport = body.passport;
      const messages: string[] = [];
      const queue: [UploadKind, File][] = [
        ...(files.invoice ? [["invoice", files.invoice] as [UploadKind, File]] : []),
        ...files.photos.map((photo) => ["photo", photo] as [UploadKind, File]),
      ];
      for (const [kind, file] of queue) {
        const outcome = await uploadEstablishmentFile(body.id, body.uploadToken, kind, file);
        if (outcome.ok) passport = outcome.passport;
        else messages.push(outcome.error);
      }
      setSaved({ id: body.id, uploadToken: body.uploadToken, name: form.name.trim(), passport, messages });
    } catch {
      setError("Não foi possível enviar o diagnóstico. Tente de novo.");
    } finally {
      setSending(false);
    }
  }

  if (saved) {
    return (
      <EstablishmentFeedback
        id={saved.id}
        uploadToken={saved.uploadToken}
        name={saved.name}
        passport={saved.passport}
        initialMessages={saved.messages}
        onRestart={() => setSaved(null)}
      />
    );
  }

  return (
    <main className="mx-auto max-w-5xl px-6 pb-16">
      <h1 className="text-3xl font-bold md:text-4xl">Diagnóstico gratuito do seu espaço</h1>
      <p className="mt-2 text-mist/80">
        Sem custo e sem mexer na parte elétrica. Investimento, instalação e
        operação ficam com o operador.
      </p>
      <p className="mt-2 text-sm text-mist/70">
        Responda o que souber. O que ficar em branco a equipe Elyo confirma
        depois com você.
      </p>
      {error && (
        <p role="alert" className="mt-4 text-red-300">
          {error}
        </p>
      )}
      <EstablishmentForm sending={sending} onSubmit={handleSubmit} />
    </main>
  );
}
