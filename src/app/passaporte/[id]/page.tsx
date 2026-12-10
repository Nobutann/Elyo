import Image from "next/image";
import { notFound } from "next/navigation";
import PassportView from "@/components/PassportView";
import { sampleEstablishment } from "@/lib/passport-sample";
import { createServerSupabase } from "@/lib/supabase";
import PassportUpdateForm from "@/components/PassportUpdateForm";

type PageProps = { params: Promise<{ id: string }> };

async function findPassport(id: string) {
  if (id === "exemplo") {
    return sampleEstablishment;
  }
  const { data, error } = await createServerSupabase()
    .from("establishments")
    .select("name, passport, created_at")
    .eq("id", id)
    .maybeSingle();
  // 22P02: o id da URL não é um uuid
  if (error && error.code !== "22P02") throw error;
  return data && {
    name: data.name,
    passport: data.passport,
    updatedAt: data.created_at,
    verifiedBy: null,
  };
}

export default async function PassportPage({ params }: PageProps) {
  const { id } = await params;
  const establishment = await findPassport(id);
  if (!establishment) notFound();

  return (
    <>
      <header className="mx-auto flex max-w-5xl items-center px-6 py-6 print:hidden">
        <Image
          src="/brand/elyo-logo-horizontal.png"
          alt="Elyo"
          width={1100}
          height={203}
          priority
          className="h-8 w-auto"
        />
      </header>
      <PassportView
        name={establishment.name}
        passport={establishment.passport}
        updatedAt={establishment.updatedAt}
        verifiedBy={establishment.verifiedBy}
        sample={id === "exemplo"}
      />
      {id !== "exemplo" && (
        <div className="print:hidden">
          <PassportUpdateForm id={id} passport={establishment.passport} />
        </div>
      )}
    </>
  );
}