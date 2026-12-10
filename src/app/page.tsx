import Image from "next/image";
import Link from "next/link";

const entries = [
  {
    href: "/cadastro",
    title: "Sou estabelecimento",
    text: "Descubra, sem custo e sem mexer na parte elétrica, se o seu espaço pode receber recarga.",
  },
  {
    href: "/criterios",
    title: "Sou operador de recarga",
    text: "Informe seus critérios e veja o Passaporte avaliado por eles.",
  },
  {
    href: "/comparativo",
    title: "Comparar locais",
    text: "Veja de 3 a 5 locais lado a lado e registre a decisão.",
  },
];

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
        <h1 className="text-3xl font-bold md:text-4xl">
          Saiba quais locais valem a visita antes de mandar alguém a campo
        </h1>
        <p className="mt-4 max-w-3xl text-mist/80">
          O Passaporte de Oportunidade reúne, por local, dados de território,
          energia, tecnologia, risco e interesse do dono. Cada dado mostra sua
          fonte e se é documentado, declarado, estimado ou desconhecido, e o
          Passaporte termina em um próximo passo: avançar, pedir dado, vistoriar
          ou descartar.
        </p>

        <nav aria-label="Acessos" className="mt-10">
          <ul className="grid gap-4 md:grid-cols-3">
            {entries.map((entry) => (
              <li key={entry.href}>
                <Link
                  href={entry.href}
                  className="block h-full rounded-lg border border-mist/25 p-5 hover:border-brand-orange focus:outline-none focus:ring-2 focus:ring-brand-orange"
                >
                  <h2 className="text-lg font-bold text-brand-orange">
                    {entry.title}
                  </h2>
                  <p className="mt-2 text-sm text-mist/80">{entry.text}</p>
                </Link>
              </li>
            ))}
          </ul>
        </nav>
        <Link
          href="/simulador"
          className="mt-6 inline-flex items-center gap-2 rounded-lg border border-brand-purple/60 px-4 py-2 text-sm font-medium text-brand-purple hover:border-brand-purple hover:bg-brand-purple/10 focus:outline-none focus:ring-2 focus:ring-brand-purple"
        >
          Simulador de viabilidade (versão de teste)
          <span aria-hidden="true">→</span>
        </Link>

        <p className="mt-10 max-w-3xl text-sm text-mist/70">
          Triagem preliminar. Não substitui vistoria, laudo, ART nem aprovação
          da distribuidora. A Elyo atua antes da implantação: não opera
          eletropostos, não vende hardware e não faz projeto elétrico.
        </p>
      </main>
    </>
  );
}