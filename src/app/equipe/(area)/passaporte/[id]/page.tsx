import { notFound, redirect } from "next/navigation";
import PassportUpdateForm from "@/components/PassportUpdateForm";
import PassportView from "@/components/PassportView";
import { createServerSupabase } from "@/lib/supabase";
import { getTeamUser } from "@/lib/team-session";

type PageProps = { params: Promise<{ id: string }> };

export default async function TeamPassportPage({ params }: PageProps) {
  if (!(await getTeamUser())) redirect("/equipe/login");
  const { id } = await params;

  const { data, error } = await createServerSupabase()
    .from("establishments")
    .select("name, passport, created_at")
    .eq("id", id)
    .maybeSingle();
  // 22P02: o id da URL não é um uuid
  if (error && error.code !== "22P02") throw error;
  if (!data) notFound();

  return (
    <>
      <PassportView name={data.name} passport={data.passport} updatedAt={data.created_at} />
      <div className="print:hidden">
        <PassportUpdateForm id={id} passport={data.passport} />
      </div>
    </>
  );
}
