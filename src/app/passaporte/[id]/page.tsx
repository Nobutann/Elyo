import Link from "next/link";
import { notFound } from "next/navigation";
import BrandHeader from "@/components/BrandHeader";
import PassportView from "@/components/PassportView";
import { canOpenFullPassport } from "@/lib/passport-access";
import { findAccessGrant } from "@/lib/passport-access-store";
import { sampleEstablishment } from "@/lib/passport-sample";
import { createServerSupabase } from "@/lib/supabase";
import { getTeamUser } from "@/lib/team-session";

type PageProps = {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ token?: string | string[] }>;
};

async function findPassport(id: string) {
  const { data, error } = await createServerSupabase()
    .from("establishments")
    .select("name, passport, created_at")
    .eq("id", id)
    .maybeSingle();
  // 22P02: o id da URL não é um uuid
  if (error && error.code !== "22P02") throw error;
  return data;
}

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

  const establishment = await findPassport(id);
  if (!establishment) notFound();

  return (
    <>
      <BrandHeader />
      <PassportView
        name={establishment.name}
        passport={establishment.passport}
        updatedAt={establishment.created_at}
      />
    </>
  );
}
