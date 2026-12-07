import type { ScaleComparison } from "@/lib/results";
import { adoptionScenarios, flagLabel, formatBRL, formatMonths } from "@/lib/results";

type Props = {
  comparison: ScaleComparison[];
  budget: number;
  targetMonths: number;
};

function percent(value: number): string {
  return `${Math.round(value * 100)}%`;
}

export default function ScaleResults({ comparison, budget, targetMonths }: Props) {
  const main = comparison[0];
  const mainEvaluation = main.scenarios[1].evaluation;

  return (
    <section aria-labelledby="result-title">
      <h2 id="result-title">Resultado</h2>

      <section aria-labelledby="summary-title">
        <h3 id="summary-title">Resumo para {main.points} pontos</h3>
        <dl>
          <div>
            <dt>Seu teto de investimento</dt>
            <dd>{formatBRL(budget)}</dd>
          </div>
          <div>
            <dt>Custo estimado da alternativa</dt>
            <dd>{formatBRL(main.capex)}</dd>
          </div>
          <div>
            <dt>Investimento máximo para a meta de {targetMonths} meses</dt>
            <dd>
              {mainEvaluation.maxInvestment === null
                ? "aguardando dados de demanda"
                : formatBRL(mainEvaluation.maxInvestment)}
            </dd>
          </div>
          <div>
            <dt>Recargas necessárias por mês</dt>
            <dd>
              {main.requiredSessionsPerMonth === null
                ? "nenhuma meta recupera o investimento"
                : main.requiredSessionsPerMonth}
            </dd>
          </div>
          <div>
            <dt>Adesão exigida</dt>
            <dd>
              {main.requiredAdoption === null
                ? "informe as visitas por dia"
                : percent(main.requiredAdoption)}
            </dd>
          </div>
        </dl>
        {mainEvaluation.flags.length > 0 && (
          <ul aria-label="Alertas">
            {mainEvaluation.flags.map((flag) => (
              <li key={flag}>{flagLabel(flag)}</li>
            ))}
          </ul>
        )}
      </section>

      <section aria-labelledby="compare-title">
        <h3 id="compare-title">Comparação por escala e adesão</h3>
        <div style={{ overflowX: "auto" }}>
          <table>
            <caption>
              Saldo mensal e prazo de retorno para cada escala, com adesão de
              10%, 30% e 60%
            </caption>
            <thead>
              <tr>
                <th scope="col">Pontos</th>
                <th scope="col">Obra estimada</th>
                {adoptionScenarios.map((a) => (
                  <th scope="col" key={a}>
                    Adesão {percent(a)}
                  </th>
                ))}
                <th scope="col">Alertas</th>
              </tr>
            </thead>
            <tbody>
              {comparison.map((scale) => {
                const flags = scale.scenarios[1].evaluation.flags;
                return (
                  <tr key={scale.points}>
                    <th scope="row">{scale.points}</th>
                    <td>{formatBRL(scale.capex)}</td>
                    {scale.scenarios.map(({ adoption, evaluation }) => (
                      <td key={adoption}>
                        {evaluation.result === null ? (
                          "pendente"
                        ) : (
                          <>
                            {formatBRL(evaluation.result.monthlyBalance)}/mês
                            <br />
                            {formatMonths(evaluation.result.paybackMonths)}
                          </>
                        )}
                      </td>
                    ))}
                    <td>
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