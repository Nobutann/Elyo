import type { ScaleComparison } from "@/lib/results";
import { adoptionScenarios, flagLabel, formatBRL, formatMonths } from "@/lib/results";
import { formatCostPerKwh } from "@/lib/energy-tariff";
import { formatEstablishment } from "@/lib/site";
import type { defaultAssumptions } from "@/lib/defaults";
import { assessViability, viabilityStates } from "@/lib/viability";
import type { ValidForm } from "@/lib/validate";
import { formatQuoteMoney } from "@/lib/quotes";

type Props = {
  comparison: ScaleComparison[];
  input: ValidForm;
  assumptions: typeof defaultAssumptions;
  selectedPoints: number;
  onSelectPoints: (points: number) => void;
};

const tariffBRL = new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL" });
const viabilityColors: Record<keyof typeof viabilityStates, string> = {
  compatible: "border-emerald-300/40 text-emerald-300",
  adjustment: "border-brand-orange/70 text-brand-orange",
  pending: "border-mist/25 text-mist/80",
};

function percent(value: number): string {
  return `${Math.round(value * 100)}%`;
}

export default function ScaleResults({ comparison, input, assumptions, selectedPoints, onSelectPoints }: Props) {
  const main = comparison.find((scale) => scale.points === selectedPoints) ?? comparison[0];
  const mainEvaluation = main.scenarios[1].evaluation;
  const { budget, targetMonths, pricing, energyCosts, establishment } = input;
  const demandPending = mainEvaluation.flags.includes("needs_demand_measurement");
  const blocked = mainEvaluation.flags.includes("not_enough_spots");
  const assessment = assessViability(input, main, assumptions);
  const location = establishment && formatEstablishment(establishment);
  const quote = input.quote?.points === main.points ? input.quote : undefined;

  return (
    <section aria-labelledby="result-title" className="mt-12">
      <h2 id="result-title" className="text-2xl font-bold">
        Resultado
      </h2>
      {location && <p className="mt-2 text-sm font-medium text-mist">{location}</p>}
      {pricing && (
        <p className="mt-2 text-sm text-mist/80">
          Preço usado de {tariffBRL.format(pricing.pricePerKwh)}/kWh
          {pricing.activationFee > 0 && ` e ${tariffBRL.format(pricing.activationFee)} por ativação`}
          {pricing.reference && (
            <> · <a className="text-brand-purple underline" href={pricing.reference.url}>{pricing.reference.station}</a></>
          )}
        </p>
      )}
      {energyCosts && (
        <p className="mt-2 text-sm text-mist/80">
          Energia e custos variáveis usados de {formatCostPerKwh.format(energyCosts.basePerKwh + energyCosts.extrasPerKwh)}/kWh
          {energyCosts.reference && (
            <> · <a className="text-brand-purple underline" href={energyCosts.reference.url}>Tarifa-base B3 da Neoenergia PE</a></>
          )}
          {energyCosts.reference && establishment && establishment.state !== "PE" &&
            ` · Confira o custo na fatura do local em ${establishment.state}.`}
        </p>
      )}

      <section aria-labelledby="viability-title" className="mt-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h3 id="viability-title" className="text-lg font-bold text-brand-purple">Triagem preliminar</h3>
          <div className="flex items-center gap-2">
            <label htmlFor="viability-scale" className="text-sm text-mist/80">Escala avaliada</label>
            <select
              id="viability-scale"
              value={main.points}
              onChange={(event) => onSelectPoints(Number(event.target.value))}
              className="rounded-lg border border-mist/25 bg-ink px-3 py-2 text-mist outline-none focus:ring-2 focus:ring-brand-orange"
            >
              {comparison.map((scale) => (
                <option key={scale.points} value={scale.points}>{scale.points} pontos</option>
              ))}
            </select>
          </div>
        </div>
        <ul className="mt-4 grid gap-4 sm:grid-cols-2">
          {assessment.map(({ id, title, status, reason, action }) => (
            <li key={id} className="rounded-2xl border border-mist/15 bg-ink/70 p-5 backdrop-blur">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h4 className="font-bold text-mist">{title}</h4>
                <span className={`rounded-full border px-2.5 py-1 text-xs font-bold ${viabilityColors[status]}`}>
                  {viabilityStates[status]}
                </span>
              </div>
              <p className="mt-3 text-sm text-mist/80">{reason}</p>
              <p className="mt-2 text-sm text-mist/80"><strong className="text-mist">Próxima ação.</strong> {action}</p>
            </li>
          ))}
        </ul>
      </section>

      <section aria-labelledby="summary-title" className="mt-6">
        <h3 id="summary-title" className="text-lg font-bold text-brand-purple">
          Resumo para {main.points} pontos
        </h3>
        {quote && (
          <p className="mt-2 text-sm text-mist/80">
            Proposta de {quote.provider} · {formatQuoteMoney(quote.installationCost)} de implantação e {formatQuoteMoney(quote.monthlyFixedCost)}/mês de custos fixos.
          </p>
        )}
        {blocked ? (
          <p className="mt-4 text-sm text-mist/80">Projeção bloqueada. Esta escala excede as vagas aproveitáveis do local.</p>
        ) : (
          <dl className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            <div className="rounded-2xl border border-mist/15 bg-ink/70 p-5 backdrop-blur">
              <dt className="text-sm text-mist/70">Seu teto de investimento</dt>
              <dd className="mt-1 text-2xl font-bold">{formatBRL(budget)}</dd>
            </div>
            <div className="rounded-2xl border border-mist/15 bg-ink/70 p-5 backdrop-blur">
              <dt className="text-sm text-mist/70">{quote ? "Valor cotado da alternativa" : "Custo estimado da alternativa"}</dt>
              <dd className="mt-1 text-2xl font-bold">{formatBRL(main.capex)}</dd>
            </div>
            <div className="rounded-2xl border border-brand-orange bg-ink/70 p-5 backdrop-blur">
              <dt className="text-sm text-mist/70">
                Investimento máximo para a meta de {targetMonths} meses
              </dt>
              <dd className="mt-1 text-2xl font-bold text-brand-orange">
                {mainEvaluation.maxInvestment === null
                  ? "aguardando dados de demanda"
                  : formatBRL(mainEvaluation.maxInvestment)}
              </dd>
            </div>
            <div className="rounded-2xl border border-mist/15 bg-ink/70 p-5 backdrop-blur">
              <dt className="text-sm text-mist/70">Recargas necessárias por mês</dt>
              <dd className="mt-1 text-2xl font-bold">
                {main.requiredSessionsPerMonth === null
                  ? "nenhuma meta recupera o investimento"
                  : main.requiredSessionsPerMonth}
              </dd>
            </div>
            <div className="rounded-2xl border border-mist/15 bg-ink/70 p-5 backdrop-blur">
              <dt className="text-sm text-mist/70">Adesão exigida</dt>
              <dd className="mt-1 text-2xl font-bold">
                {main.requiredAdoption !== null && percent(main.requiredAdoption)}
                {main.requiredAdoption === null && (
                  demandPending ? "aguardando contagem" : "indisponível neste cenário"
                )}
              </dd>
            </div>
          </dl>
        )}
      </section>

      <section aria-labelledby="compare-title" className="mt-10">
        <h3 id="compare-title" className="text-lg font-bold text-brand-purple">
          Comparação por escala e adesão
        </h3>
        <div className="mt-4 overflow-x-auto rounded-2xl border border-mist/15 bg-ink/70 backdrop-blur">
          <table className="w-full min-w-[40rem] border-collapse text-left text-sm">
            <caption className="p-4 text-left text-mist/70">
              Saldo mensal e prazo de retorno para cada escala, com adesão de
              10%, 30% e 60%
            </caption>
            <thead>
              <tr className="border-b border-mist/20 text-mist/80">
                <th scope="col" className="px-4 py-3 font-medium">Pontos</th>
                <th scope="col" className="px-4 py-3 font-medium">Obra</th>
                {adoptionScenarios.map((a) => (
                  <th scope="col" key={a} className="px-4 py-3 font-medium">
                    Adesão {percent(a)}
                  </th>
                ))}
                <th scope="col" className="px-4 py-3 font-medium">Alertas a 30% de adesão</th>
              </tr>
            </thead>
            <tbody>
              {comparison.map((scale) => {
                const flags = scale.scenarios[1].evaluation.flags;
                return (
                  <tr key={scale.points} className="border-b border-mist/10 align-top last:border-0">
                    <th scope="row" className="px-4 py-3 font-bold">{scale.points}</th>
                    <td className="px-4 py-3">
                      {input.quote?.points === scale.points
                        ? <>{formatQuoteMoney(scale.capex)} <span className="text-mist/70">cotada</span></>
                        : formatBRL(scale.capex)}
                    </td>
                    {flags.includes("not_enough_spots") ? (
                      <td colSpan={scale.scenarios.length + 1} className="px-4 py-3 text-mist/80">
                        Projeção bloqueada por vagas insuficientes
                      </td>
                    ) : (
                      <>
                        {scale.scenarios.map(({ adoption, evaluation }) => (
                          <td key={adoption} className="px-4 py-3">
                            {evaluation.result === null ? (
                              <span className="text-mist/60">pendente</span>
                            ) : (
                              <>
                                <span
                                  className={
                                    evaluation.result.monthlyBalance < 0
                                      ? "font-bold text-red-300"
                                      : "font-bold text-emerald-300"
                                  }
                                >
                                  {formatBRL(evaluation.result.monthlyBalance)}/mês
                                </span>
                                <br />
                                <span className="text-mist/70">
                                  {formatMonths(evaluation.result.paybackMonths)}
                                </span>
                              </>
                            )}
                          </td>
                        ))}
                        <td className="px-4 py-3 text-mist/80">
                          {flags.length === 0
                            ? "nenhum"
                            : flags.map(flagLabel).join("; ")}
                        </td>
                      </>
                    )}
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </section>
    </section>
  );
}
