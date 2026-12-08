import type { ScaleComparison } from "@/lib/results";
import { adoptionScenarios, flagLabel, formatBRL, formatMonths } from "@/lib/results";
import { formatCostPerKwh } from "@/lib/energy-tariff";
import { demandOrigins, formatEstablishment, powerOrigins } from "@/lib/site";
import type { ValidForm } from "@/lib/validate";

type Props = {
  comparison: ScaleComparison[];
  input: ValidForm;
};

const tariffBRL = new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL" });
const number = new Intl.NumberFormat("pt-BR", { maximumFractionDigits: 6 });

function percent(value: number): string {
  return `${Math.round(value * 100)}%`;
}

export default function ScaleResults({ comparison, input }: Props) {
  const main = comparison[0];
  const mainEvaluation = main.scenarios[1].evaluation;
  const { budget, targetMonths, pricing, energyCosts, establishment, plugInVisitsPerDay, totalKw, demandOrigin, powerOrigin } = input;
  const demandPending = mainEvaluation.flags.includes("needs_demand_measurement");
  const conditional = totalKw === null || powerOrigin !== "confirmed";
  const location = establishment && formatEstablishment(establishment);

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

      <dl className="mt-6 grid gap-4 sm:grid-cols-2">
        <div className="rounded-2xl border border-mist/15 bg-ink/70 p-5 backdrop-blur">
          <dt className="font-bold text-brand-purple">Demanda local</dt>
          <dd className="mt-2 text-sm text-mist/80">
            {plugInVisitsPerDay === null
              ? "Visitas diárias ainda não informadas."
              : `${number.format(plugInVisitsPerDay)} visitas/dia · ${demandOrigin ? demandOrigins[demandOrigin] : "Origem não registrada"}`}
            {demandPending && <p className="mt-2">Projeção de vendas pendente. Conte as visitas de elétricos em dias representativos para calcular as vendas.</p>}
            {!demandPending && !demandOrigin && <p className="mt-2">Confirme a contagem usada nesta simulação.</p>}
          </dd>
        </div>
        <div className="rounded-2xl border border-mist/15 bg-ink/70 p-5 backdrop-blur">
          <dt className="font-bold text-brand-purple">Potência disponível no pico</dt>
          <dd className="mt-2 text-sm text-mist/80">
            {totalKw === null
              ? "Potência ainda não informada."
              : `${number.format(totalKw)} kW · ${powerOrigin ? powerOrigins[powerOrigin] : "Origem não registrada"}`}
            {conditional && (
              <p className="mt-2">
                <strong className="text-brand-orange">Resultado condicional.</strong>{" "}
                {totalKw === null && "O cálculo assume que cada carregador pode usar sua potência nominal. "}
                Confirme a capacidade disponível em vistoria ou no projeto elétrico.
              </p>
            )}
          </dd>
        </div>
      </dl>

      <section aria-labelledby="summary-title" className="mt-6">
        <h3 id="summary-title" className="text-lg font-bold text-brand-purple">
          Resumo para {main.points} pontos
        </h3>
        <dl className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          <div className="rounded-2xl border border-mist/15 bg-ink/70 p-5 backdrop-blur">
            <dt className="text-sm text-mist/70">Seu teto de investimento</dt>
            <dd className="mt-1 text-2xl font-bold">{formatBRL(budget)}</dd>
          </div>
          <div className="rounded-2xl border border-mist/15 bg-ink/70 p-5 backdrop-blur">
            <dt className="text-sm text-mist/70">Custo estimado da alternativa</dt>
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
        {mainEvaluation.flags.length > 0 && (
          <ul aria-label="Alertas" className="mt-4 flex flex-wrap gap-2">
            {mainEvaluation.flags.map((flag) => (
              <li
                key={flag}
                className="rounded-full border border-brand-purple/60 bg-brand-purple/15 px-3 py-1 text-sm"
              >
                {flagLabel(flag)}
              </li>
            ))}
          </ul>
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
                <th scope="col" className="px-4 py-3 font-medium">Obra estimada</th>
                {adoptionScenarios.map((a) => (
                  <th scope="col" key={a} className="px-4 py-3 font-medium">
                    Adesão {percent(a)}
                  </th>
                ))}
                <th scope="col" className="px-4 py-3 font-medium">Alertas</th>
              </tr>
            </thead>
            <tbody>
              {comparison.map((scale) => {
                const flags = scale.scenarios[1].evaluation.flags;
                return (
                  <tr key={scale.points} className="border-b border-mist/10 align-top last:border-0">
                    <th scope="row" className="px-4 py-3 font-bold">{scale.points}</th>
                    <td className="px-4 py-3">{formatBRL(scale.capex)}</td>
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
