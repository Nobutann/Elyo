import Link from "next/link";
import { notFound } from "next/navigation";
import BrandHeader from "@/components/BrandHeader";
import PassportView from "@/components/PassportView";
import { canOpenFullPassport } from "@/lib/passport-access";
import { findAccessGrant } from "@/lib/passport-access-store";
import { sampleEstablishment } from "@/lib/passport-sample";
import { loadPassportRecord } from "@/lib/passport-record";
import { createServerSupabase } from "@/lib/supabase";
import { getTeamUser } from "@/lib/team-session";

type PageProps = {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ token?: string | string[] }>;
};

export default async function PassportPage({ params, searchParams }: PageProps) {
  const { id } = await params;

  if (id === "exemplo") {
    return (
      <>
        <BrandHeader />
        <PassportView {...sampleEstablishment} sample />
      </>
    );
  }

  const { token } = await searchParams;
  const grant = typeof token === "string" && token ? await findAccessGrant(token) : null;
  const isTeam = (await getTeamUser()) !== null;

  if (!canOpenFullPassport({ isTeam, establishmentId: id, grant })) {
    return (
      <>
        <BrandHeader />
        <main className="mx-auto max-w-5xl px-6 pb-16">
          <h1 className="text-3xl font-bold md:text-4xl">Passaporte de acesso restrito</h1>
          <p className="mt-4 max-w-3xl text-mist/80">
            O Passaporte completo só abre para a equipe Elyo ou pelo link
            liberado ao operador que decidiu avançar neste local.
          </p>
          <Link href="/passaporte/exemplo" className="mt-6 inline-flex font-medium text-brand-purple hover:underline">
            Ver um Passaporte de exemplo <span aria-hidden="true">&nbsp;→</span>
          </Link>
        </main>
      </>
    );
  }

  const record = await loadPassportRecord(id);
  if (!record) notFound();
  const contact = await createServerSupabase()
    .from("contacts")
    .select("name, role, phone, email")
    .eq("establishment_id", id)
    .maybeSingle();
  if (contact.error) throw contact.error;

  return (
    <>
      <BrandHeader />
      <PassportView
        name={record.name}
        passport={record.passport}
        updatedAt={record.lastChange?.changedAt ?? record.createdAt}
        verifiedBy={record.lastChange ? "Equipe Elyo" : null}
      />
      <section aria-labelledby="contact-title" className="mx-auto max-w-5xl px-6 pb-16">
        <h2 id="contact-title" className="text-lg font-bold text-brand-orange">
          Contato do decisor
        </h2>
        {contact.data ? (
          <dl className="mt-3 grid gap-3 text-sm md:grid-cols-4">
            {[
              ["Nome", contact.data.name],
              ["Cargo", contact.data.role],
              ["Telefone", contact.data.phone],
              ["E-mail", contact.data.email],
            ].map(([label, value]) => (
              <div key={label}>
                <dt className="text-mist/70">{label}</dt>
                <dd className="font-bold">{value ?? "Não informado"}</dd>
              </div>
            ))}
          </dl>
        ) : (
          <p className="mt-3 text-sm text-mist/70">Contato ainda não registrado. Fale com a equipe Elyo.</p>
        )}
      </section>
    </>
  );
}
