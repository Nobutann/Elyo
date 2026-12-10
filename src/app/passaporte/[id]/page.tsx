import Image from "next/image";
import { notFound } from "next/navigation";
import PassportView from "@/components/PassportView";
import { samplePassport } from "@/lib/passport-sample";

type PageProps = { params: Promise<{ id: string }> };

export default async function PassportPage({ params }: PageProps) {
  const { id } = await params;
  if (id !== "exemplo") notFound();

  return (
    <>
      <header className="mx-auto flex max-w-5xl items-center px-6 py-6">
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
        title="Passaporte de Oportunidade"
        passport={samplePassport}
      />
    </>
  );
}