import { redirect } from "next/navigation";
import BrandHeader from "@/components/BrandHeader";
import TeamLoginForm from "@/components/TeamLoginForm";
import { getTeamUser } from "@/lib/team-session";

export default async function TeamLoginPage() {
  if (await getTeamUser()) redirect("/equipe");

  return (
    <>
      <BrandHeader />
      <main className="mx-auto max-w-5xl px-6 pb-16">
        <h1 className="text-3xl font-bold md:text-4xl">Área da equipe Elyo</h1>
        <p className="mt-2 text-mist/80">
          Acesso restrito à equipe que revisa os Passaportes.
        </p>
        <TeamLoginForm />
      </main>
    </>
  );
}
