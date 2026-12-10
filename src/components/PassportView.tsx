import PrintButton from "@/components/PrintButton";
import {
  normalizePassport,
  recommendNextStep,
  type DataPoint,
  type Passport,
} from "@/lib/passport";
import {
  dimensionLabels,
  fieldLabels,
  formatReasons,
  formatStatusCounts,
  nextStepLabels,
  resolverLabels,
  statusLabels,
} from "@/lib/passport-labels";
import { countStatuses, listGaps } from "@/lib/passport-summary";

function formatValue(point: DataPoint): string {
  if (point.value === null) return "Sem informação";
  if (typeof point.value === "boolean") return point.value ? "Sim" : "Não";
  return String(point.value);
}

function formatDate(iso: string): string {
  return new Date(iso).toLocaleDateString("pt-BR", {
    timeZone: "America/Recife",
  });
}

function StatusBadge({ point }: { point: DataPoint }) {
  const status = statusLabels[point.status];
  return (
    <span className="rounded border border-mist/30 px-2 py-0.5 text-xs">
      <span aria-hidden="true">{status.symbol} </span>
      {status.text}
    </span>
  );
}

type PassportViewProps = {
  name: string;
  passport: Passport;
  updatedAt?: string | null;
  verifiedBy?: string | null;
  sample?: boolean;
};

export default function PassportView({
  name,
  passport: stored,
  updatedAt,
  verifiedBy,
  sample = false,
}: PassportViewProps) {
  const passport = normalizePassport(stored);
  const recommendation = recommendNextStep(passport);
  const step = nextStepLabels[recommendation.step];
  const gaps = listGaps(passport);
  const dimensions = Object.keys(dimensionLabels) as (keyof Passport)[];

  return (
    <main className="mx-auto max-w-5xl px-6 pb-16">
      {sample && (
        <p className="mb-4 rounded-lg border border-brand-purple bg-brand-purple/15 px-4 py-2 font-bold text-brand-purple">
          Exemplo ilustrativo com dados fictícios
        </p>
      )}
      <h1 className="text-3xl font-bold md:text-4xl">
        Passaporte de Oportunidade · {name}
      </h1>
      <p className="mt-2 text-sm text-mist/70">
        Triagem preliminar. Não substitui vistoria, laudo, ART nem aprovação da
        distribuidora.
      </p>
      <div className="mt-4 flex flex-wrap items-center justify-between gap-4">
        <p className="text-sm text-mist/80">
          {updatedAt && <>Atualizado em {formatDate(updatedAt)} · </>}
          {verifiedBy
            ? `Verificado por último por: ${verifiedBy}`
            : "Ainda não verificado pela equipe Elyo"}
        </p>
        <PrintButton />
      </div>

      <section
        aria-labelledby="next-step-title"
        className="mt-6 rounded-2xl border border-brand-orange/60 bg-ink/70 p-6"
      >
        <h2 id="next-step-title" className="text-lg font-bold text-brand-orange">
          Próximo passo recomendado
        </h2>
        <p className="mt-2 text-2xl font-bold">{step.title}</p>
        <p className="mt-1 text-mist/80">{step.description}</p>
        <h3 className="mt-4 font-bold">Por que este passo</h3>
        <p className="mt-1">
          {step.title} · {formatReasons(recommendation.reasons)}
        </p>
      </section>

      <section
        aria-labelledby="gaps-title"
        className="mt-6 rounded-2xl border border-mist/15 bg-ink/70 p-6"
      >
        <h2 id="gaps-title" className="text-lg font-bold text-brand-orange">
          O que falta
        </h2>
        {gaps.length === 0 ? (
          <p className="mt-3 text-sm text-mist/70">
            Nenhum dado desconhecido ou estimado.
          </p>
        ) : (
          <div className="mt-3 overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="text-mist/70">
                <tr>
                  <th scope="col" className="py-2 pr-4 font-medium">Dado</th>
                  <th scope="col" className="py-2 pr-4 font-medium">Dimensão</th>
                  <th scope="col" className="py-2 pr-4 font-medium">Status</th>
                  <th scope="col" className="py-2 font-medium">Quem resolve</th>
                </tr>
              </thead>
              <tbody>
                {gaps.map((gap) => (
                  <tr key={`${gap.dimension}-${gap.field}`} className="border-t border-mist/15">
                    <th scope="row" className="py-2 pr-4 font-medium">
                      {fieldLabels(gap.field)}
                    </th>
                    <td className="py-2 pr-4">{dimensionLabels[gap.dimension]}</td>
                    <td className="py-2 pr-4">
                      <StatusBadge point={passport[gap.dimension][gap.field]} />
                    </td>
                    <td className="py-2">{resolverLabels[gap.resolver]}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      <div className="mt-6 grid gap-6 md:grid-cols-2 print:block">
        {dimensions.map((key) => {
          const entries = Object.entries(passport[key]);
          const headingId = `dimension-${key}`;
          return (
            <section
              key={key}
              aria-labelledby={headingId}
              className="rounded-2xl border border-mist/15 bg-ink/70 p-6 print:mb-4 print:break-inside-avoid"
            >
              <h2 id={headingId} className="text-lg font-bold text-brand-purple">
                {dimensionLabels[key]}
              </h2>
              <p className="mt-1 text-sm text-mist/70">
                {formatStatusCounts(countStatuses(passport[key]))}
              </p>
              <dl className="mt-3 flex flex-col gap-4">
                {entries.map(([field, point]) => (
                  <div key={field}>
                    <dt className="text-sm font-medium text-mist/80">
                      {fieldLabels(field)}
                    </dt>
                    <dd className="mt-0.5">
                      <span className="mr-2 font-bold">{formatValue(point)}</span>
                      <StatusBadge point={point} />
                      <span className="mt-1 block text-xs text-mist/60">
                        {point.source ? `Fonte: ${point.source}` : "Lacuna: sem fonte"}
                      </span>
                    </dd>
                  </div>
                ))}
              </dl>
            </section>
          );
        })}
      </div>
    </main>
  );
}
