import SiteHeader from "@/components/SiteHeader";
import Comparison from "@/components/Comparison";

type PageProps = { searchParams: Promise<{ operador?: string | string[] }> };

export default async function ComparisonPage({ searchParams }: PageProps) {
  const { operador } = await searchParams;
  return (
    <>
      <SiteHeader />
      <Comparison operatorId={typeof operador === "string" ? operador : undefined} />
    </>
  );
}
