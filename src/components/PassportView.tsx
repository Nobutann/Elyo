import { recommendNextStep, type DataPoint, type Passport } from "@/lib/passport";
import {
  dimensionLabels,
  fieldLabels,
  nextStepLabels,
  statusLabels,
} from "@/lib/passport-labels";

function formatValue(point: DataPoint): string {
  if (point.value === null) return "Sem informação";
  if (typeof point.value === "boolean") return point.value ? "Sim" : "Não";
  return String(point.value);
}

type PassportViewProps = {
  title: string;
  passport: Passport;
};

export default function PassportView({ title, passport }: PassportViewProps) {
  const step = nextStepLabels[recommendNextStep(passport).step];
  const dimensions = Object.keys(dimensionLabels) as (keyof Passport)[];

  return (
    <main className="mx-auto max-w-5xl px-6 pb-16">
      <h1 className="text-3xl font-bold md:text-4xl">{title}</h1>
      <p className="mt-2 text-sm text-mist/70">
        Triagem preliminar. Não substitui vistoria, laudo, ART nem aprovação da
        distribuidora.
      </p>

      <section
        aria-labelledby="next-step-title"
        className="mt-8 rounded-2xl border border-brand-orange/60 bg-ink/70 p-6"
      >
        <h2 id="next-step-title" className="text-lg font-bold text-brand-orange">
          Próximo passo recomendado
        </h2>
        <p className="mt-2 text-2xl font-bold">{step.title}</p>
        <p className="mt-1 text-mist/80">{step.description}</p>
      </section>

      <div className="mt-6 grid gap-6 md:grid-cols-2">
        {dimensions.map((key) => {
          const entries = Object.entries(passport[key]);
          const headingId = `dimension-${key}`;
          return (
            <section
              key={key}
              aria-labelledby={headingId}
              className="rounded-2xl border border-mist/15 bg-ink/70 p-6"
            >
              <h2 id={headingId} className="text-lg font-bold text-brand-purple">
                {dimensionLabels[key]}
              </h2>
              {entries.length === 0 ? (
                <p className="mt-3 text-sm text-mist/70">
                  Nenhum dado registrado nesta dimensão.
                </p>
              ) : (
                <dl className="mt-3 flex flex-col gap-4">
                  {entries.map(([field, point]) => {
                    const status = statusLabels[point.status];
                    return (
                      <div key={field}>
                        <dt className="text-sm font-medium text-mist/80">
                          {fieldLabels(field)}
                        </dt>
                        <dd className="mt-0.5">
                          <span className="font-bold">{formatValue(point)}</span>
                          <span className="ml-2 rounded border border-mist/30 px-2 py-0.5 text-xs">
                            <span aria-hidden="true">{status.symbol} </span>
                            {status.text}
                          </span>
                          <span className="mt-1 block text-xs text-mist/60">
                            {point.source
                              ? `Fonte: ${point.source}`
                              : "Lacuna: sem fonte"}
                          </span>
                        </dd>
                      </div>
                    );
                  })}
                </dl>
              )}
            </section>
          );
        })}
      </div>
    </main>
  );
}