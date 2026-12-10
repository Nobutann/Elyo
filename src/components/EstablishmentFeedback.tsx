"use client";

import { useState } from "react";
import { INVOICE_ACCEPT, PHOTO_ACCEPT } from "@/components/EstablishmentForm";
import { summarizeForEstablishment } from "@/lib/establishment-feedback";
import type { Passport } from "@/lib/passport";
import { uploadEstablishmentFile } from "@/lib/upload-client";
import type { UploadKind } from "@/lib/uploads";

const buttonClass =
  "rounded-lg border border-brand-purple px-4 py-2 font-bold text-brand-purple transition hover:bg-brand-purple/15 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-orange";

const sectionClass = "mt-6 rounded-2xl border border-mist/15 bg-ink/70 p-6";

function MissingUpload({
  kind,
  label,
  reason,
  onUpload,
}: {
  kind: UploadKind;
  label: string;
  reason: string;
  onUpload: (kind: UploadKind, files: File[]) => Promise<void>;
}) {
  const [files, setFiles] = useState<File[]>([]);
  const [sending, setSending] = useState(false);
  const inputId = `missing-${kind}`;

  return (
    <li className="flex flex-col gap-2 border-t border-mist/15 pt-4 first:border-t-0 first:pt-0">
      <h3 className="font-bold">{label}</h3>
      <p className="text-sm text-mist/70">{reason}</p>
      <label htmlFor={inputId} className="text-sm">
        {kind === "invoice" ? "Arquivo da fatura (PDF ou foto, até 4 MB)" : "Fotos (JPEG, PNG ou WEBP, até 4 MB cada)"}
      </label>
      <div className="flex flex-wrap items-center gap-3">
        <input
          id={inputId}
          type="file"
          accept={kind === "invoice" ? INVOICE_ACCEPT : PHOTO_ACCEPT}
          multiple={kind === "photo"}
          onChange={(e) => setFiles(Array.from(e.target.files ?? []))}
          className="text-sm text-mist file:mr-3 file:rounded-lg file:border-0 file:bg-brand-purple/20 file:px-3 file:py-2 file:font-bold file:text-brand-purple"
        />
        <button
          type="button"
          disabled={files.length === 0 || sending}
          onClick={async () => {
            setSending(true);
            await onUpload(kind, files);
            setSending(false);
          }}
          className={buttonClass}
        >
          {sending ? "Enviando..." : "Enviar"}
        </button>
      </div>
    </li>
  );
}

export default function EstablishmentFeedback({
  id,
  uploadToken,
  name,
  passport: initialPassport,
  initialMessages,
  onRestart,
}: {
  id: string;
  uploadToken: string;
  name: string;
  passport: Passport;
  initialMessages: string[];
  onRestart: () => void;
}) {
  const [passport, setPassport] = useState(initialPassport);
  const [messages, setMessages] = useState(initialMessages);
  const { known, missing, toConfirm } = summarizeForEstablishment(passport);

  async function upload(kind: UploadKind, files: File[]) {
    const errors: string[] = [];
    for (const file of files) {
      const outcome = await uploadEstablishmentFile(id, uploadToken, kind, file);
      if (outcome.ok) setPassport(outcome.passport);
      else errors.push(outcome.error);
    }
    setMessages(errors.length > 0 ? errors : ["Arquivo recebido. Obrigado!"]);
  }

  return (
    <main className="mx-auto max-w-5xl px-6 pb-16">
      <h1 className="text-3xl font-bold md:text-4xl">Recebemos os dados do {name}</h1>
      <p className="mt-2 text-sm text-mist/70">
        Diagnóstico preliminar. Não substitui vistoria, laudo nem aprovação da
        distribuidora.
      </p>
      <div role="status" className="mt-4 text-sm">
        {messages.map((message) => (
          <p key={message}>{message}</p>
        ))}
      </div>

      <section aria-labelledby="known-title" className={sectionClass}>
        <h2 id="known-title" className="text-lg font-bold text-brand-orange">O que já sabemos</h2>
        <dl className="mt-3 grid gap-3 md:grid-cols-2">
          {known.map((item) => (
            <div key={item.label}>
              <dt className="text-sm text-mist/70">{item.label}</dt>
              <dd className="font-bold">{item.value}</dd>
            </div>
          ))}
        </dl>
      </section>

      <section aria-labelledby="missing-title" className={sectionClass}>
        <h2 id="missing-title" className="text-lg font-bold text-brand-orange">O que falta</h2>
        {missing.length === 0 ? (
          <p className="mt-3 text-sm">Fatura e fotos recebidas.</p>
        ) : (
          <ul className="mt-3 flex flex-col gap-4">
            {missing.map((item) => (
              <MissingUpload key={item.upload} kind={item.upload} label={item.label} reason={item.reason} onUpload={upload} />
            ))}
          </ul>
        )}
        {toConfirm.length > 0 && (
          <p className="mt-4 text-sm text-mist/80">
            A equipe Elyo vai confirmar com você: {toConfirm.join(", ")}.
          </p>
        )}
      </section>

      <section aria-labelledby="next-title" className={sectionClass}>
        <h2 id="next-title" className="text-lg font-bold text-brand-orange">Próximos passos</h2>
        <ol className="mt-3 list-decimal space-y-2 pl-5">
          <li>A Elyo revisa os dados enviados.</li>
          <li>Operadores de recarga compatíveis podem se interessar pelo local.</li>
          <li>Seu contato só é compartilhado com o operador que decidir avançar.</li>
        </ol>
      </section>

      <button type="button" onClick={onRestart} className={`mt-6 ${buttonClass}`}>
        Cadastrar outro local
      </button>
    </main>
  );
}
