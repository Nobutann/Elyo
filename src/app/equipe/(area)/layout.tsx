import Link from "next/link";
import { redirect } from "next/navigation";
import SiteHeader from "@/components/SiteHeader";
import { logout } from "@/app/equipe/actions";
import { getTeamUser } from "@/lib/team-session";

export default async function TeamLayout({ children }: { children: React.ReactNode }) {
  const user = await getTeamUser();
  if (!user) redirect("/equipe/login");

  return (
    <>
      <SiteHeader>
        <nav aria-label="Equipe" className="flex flex-wrap items-center gap-4 text-sm">
          <Link href="/equipe" className="font-bold text-brand-orange hover:underline">
            Locais
          </Link>
          <span className="text-mist/70">{user.email}</span>
          <form action={logout}>
            <button type="submit" className="text-brand-purple hover:underline">
              Sair
            </button>
          </form>
        </nav>
      </SiteHeader>
      {children}
    </>
  );
}
