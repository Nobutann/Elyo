import Image from "next/image";
import Link from "next/link";

const primaryLinkClass =
  "inline-flex items-center rounded-lg bg-brand-orange px-4 py-2 font-bold text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-purple";

const secondaryLinkClass =
  "inline-flex items-center rounded-lg border border-brand-orange px-4 py-2 font-bold text-brand-orange hover:bg-brand-orange/10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-purple";

const steps = [
  {
    title: "Operador cadastra critérios",
    text: "Grátis: potência, AC ou DC, horário, região e vigilância.",
  },
  {
    title: "Estabelecimento faz o diagnóstico gratuito",
    text: "Formulário guiado, fatura, fotos e consentimento LGPD.",
  },
  {
    title: "Elyo monta o Passaporte",
    text: "6 dimensões, status e fonte de cada dado, lacunas e próximo passo.",
  },
  {
    title: "Operador recebe o comparativo de 3 a 5 locais",
    text: "Resumido e anônimo, grátis. Decide: avançar, pedir dado, vistoriar ou descartar.",
  },
  {
    title: "Se avançar, a oportunidade é aceita",
    text: "Passaporte completo e contato liberados. Negociação e instalação ficam com o operador; a Elyo registra o desfecho.",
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
        <p className="mt-3 text-lg font-medium text-brand-purple">
          Pré-qualificação de locais para recarga de veículos elétricos na
          Região Metropolitana do Recife
        </p>
        <p className="mt-4 max-w-3xl text-mist/80">
          O Passaporte de Oportunidade reúne, por local, dados de território,
          energia, tecnologia, risco e interesse do dono. Cada dado mostra sua
          fonte e se é documentado, declarado, estimado ou desconhecido, e o
          Passaporte termina em um próximo passo: avançar, pedir dado, vistoriar
          ou descartar.
        </p>

        <div className="mt-10 grid gap-4 md:grid-cols-2">
          <section
            aria-labelledby="operator-title"
            className="flex flex-col rounded-lg border border-brand-orange/60 p-5"
          >
            <h2 id="operator-title" className="text-lg font-bold text-brand-orange">
              Sou operador de recarga
            </h2>
            <p className="mt-2 flex-1 text-sm text-mist/80">
              Cadastre seus critérios e receba de 3 a 5 locais da RMR
              comparados, com interesse do dono confirmado. A prévia é grátis;
              o contato é liberado quando você decide avançar.
            </p>
            <nav aria-label="Operador de recarga" className="mt-4 flex flex-wrap gap-3">
              <Link href="/criterios" className={primaryLinkClass}>
                Cadastrar critérios
              </Link>
              <Link href="/comparativo" className={secondaryLinkClass}>
                Comparar locais
              </Link>
            </nav>
          </section>

          <section
            aria-labelledby="establishment-title"
            className="flex flex-col rounded-lg border border-mist/25 p-5"
          >
            <h2 id="establishment-title" className="text-lg font-bold text-brand-orange">
              Sou estabelecimento
            </h2>
            <p className="mt-2 flex-1 text-sm text-mist/80">
              Descubra, sem custo e sem mexer na parte elétrica, se o seu espaço
              pode receber recarga. Investimento, instalação e operação ficam
              com o operador.
            </p>
            <nav aria-label="Estabelecimento" className="mt-4 flex flex-wrap gap-3">
              <Link href="/cadastro" className={secondaryLinkClass}>
                Fazer o diagnóstico gratuito
              </Link>
            </nav>
          </section>
        </div>

        <Link
          href="/passaporte/exemplo"
          className="mt-6 inline-flex items-center gap-2 font-medium text-brand-purple hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-purple"
        >
          Ver um Passaporte de exemplo <span aria-hidden="true">→</span>
        </Link>

        <section aria-labelledby="how-title" className="mt-12">
          <h2 id="how-title" className="text-2xl font-bold">
            Como funciona
          </h2>
          <ol className="mt-4 grid gap-4 md:grid-cols-5">
            {steps.map((step, index) => (
              <li key={step.title} className="rounded-lg border border-mist/15 bg-ink/70 p-4">
                <span aria-hidden="true" className="text-2xl font-bold text-brand-orange">
                  {index + 1}
                </span>
                <h3 className="mt-1 font-bold">{step.title}</h3>
                <p className="mt-1 text-sm text-mist/80">{step.text}</p>
              </li>
            ))}
          </ol>
        </section>

        <p className="mt-10 max-w-3xl text-sm text-mist/70">
          Triagem preliminar. Não substitui vistoria, laudo, ART nem aprovação
          da distribuidora. A Elyo atua antes da implantação: não opera
          eletropostos, não vende hardware e não faz projeto elétrico.
        </p>
      </main>
    </>
  );
}
