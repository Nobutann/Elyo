import Image from "next/image";
import Simulator from "@/components/Simulator";

export default function Home() {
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
      <main className="mx-auto max-w-5xl px-6 pb-16">
        <h1 className="text-3xl font-bold md:text-4xl">Simulador Elyo</h1>
        <p className="mt-2 text-mist/80">Descubra o que cabe no seu pátio.</p>
        <Simulator />
      </main>
    </>
  );
}