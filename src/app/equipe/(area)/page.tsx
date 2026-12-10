import Link from "next/link";
import { redirect } from "next/navigation";
import { normalizePassport, recommendNextStep, type DataPoint, type Passport } from "@/lib/passport";
import { nextStepLabels } from "@/lib/passport-labels";
import { createServerSupabase } from "@/lib/supabase";
import { getTeamUser } from "@/lib/team-session";

type Row = { id: string; name: string; passport: Passport; created_at: string };

function text(point: DataPoint): string {
  return point.status === "unknown" || point.value === null ? "Desconhecido" : String(point.value);
}

export default async function TeamEstablishmentsPage() {
  if (!(await getTeamUser())) redirect("/equipe/login");

  const { data, error } = await createServerSupabase()
    .from("establishments")
    .select("id, name, passport, created_at")
    .order("created_at", { ascending: false });
  if (error) throw error;
  const rows = (data ?? []) as Row[];

  return (
    <main className="mx-auto max-w-5xl px-6 pb-16">
      <h1 className="text-3xl font-bold md:text-4xl">Locais cadastrados</h1>
      {rows.length === 0 ? (
        <p className="mt-6">Nenhum local cadastrado.</p>
      ) : (
        <div className="mt-6 overflow-x-auto">
          <table className="w-full min-w-[40rem] text-left text-sm">
            <caption className="sr-only">Locais cadastrados e próximo passo</caption>
            <thead className="text-mist/70">
              <tr>
                <th scope="col" className="p-3">Local</th>
                <th scope="col" className="p-3">Cidade</th>
                <th scope="col" className="p-3">Tipo</th>
                <th scope="col" className="p-3">Próximo passo</th>
                <th scope="col" className="p-3">Cadastrado em</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((row) => {
                const passport = normalizePassport(row.passport);
                const step = nextStepLabels[recommendNextStep(passport).step];
                return (
                  <tr key={row.id} className="border-t border-mist/15">
                    <th scope="row" className="p-3 font-medium">
                      <Link href={`/equipe/passaporte/${row.id}`} className="text-brand-orange underline">
                        {row.name}
                      </Link>
                    </th>
                    <td className="p-3">{text(passport.territorial.city)}</td>
                    <td className="p-3">{text(passport.territorial.establishmentType)}</td>
                    <td className="p-3">{step.title}</td>
                    <td className="p-3">
                      {new Date(row.created_at).toLocaleDateString("pt-BR", { timeZone: "America/Recife" })}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </main>
  );
}
