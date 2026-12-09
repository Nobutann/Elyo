"use client";

import { useEffect, useState, type ReactNode } from "react";
import Link from "next/link";
import { defaultAssumptions } from "@/lib/defaults";
import { formatCostPerKwh } from "@/lib/energy-tariff";
import { reportForSavedSimulation } from "@/lib/report";
import { flagLabel, formatBRL, formatMonths } from "@/lib/results";
import { accessConditions, demandOrigins, formatEstablishment, powerOrigins } from "@/lib/site";
import { createSimulationStore, type SavedSimulation } from "@/lib/storage";
import { viabilityStates } from "@/lib/viability";
import OperatorFeedbackPanel from "./OperatorFeedback";
import QuotePanel from "./QuotePanel";
import OperationsPanel from "./OperationsPanel";
import { formatQuoteMoney } from "@/lib/quotes";
import styles from "./SimulationReport.module.css";

const date = new Intl.DateTimeFormat("pt-BR", { dateStyle: "short", timeZone: "America/Recife" });
const time = new Intl.DateTimeFormat("pt-BR", { dateStyle: "short", timeStyle: "short", timeZone: "America/Recife" });
const number = new Intl.NumberFormat("pt-BR", { maximumFractionDigits: 6 });
const percent = (value: number) => `${Math.round(value * 100)}%`;
const metric = (value: number | null, unit: string) => value === null ? "A confirmar" : `${number.format(value)} ${unit}`;
const isoDate = (value: string) => value.split("-").reverse().join("/");

function Detail({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="min-w-0">
      <dt className="text-sm font-bold">{label}</dt>
      <dd className="mt-1 text-sm">{children}</dd>
    </div>
  );
}

export default function SimulationReportView({ id }: { id: string }) {
  const [saved, setSaved] = useState<SavedSimulation | null>();
  const [readFailed, setReadFailed] = useState(false);

  useEffect(() => {
    try {
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setSaved(createSimulationStore(window.localStorage).get(id));
    } catch {
      setReadFailed(true);
    }
  }, [id]);

  if (!saved) {
    const message = readFailed
      ? "O navegador não permitiu acessar o histórico de simulações."
      : saved === null
        ? "Ficha indisponível. Abra a simulação salva no navegador onde ela foi criada."
        : "Carregando ficha…";
    return (
      <main className="mx-auto max-w-4xl px-6 py-10">
        <p role="status">{message}</p>
        <Link className="mt-4 inline-block underline" href="/">Voltar ao simulador</Link>
      </main>
    );
  }

  const report = reportForSavedSimulation(saved);
  const input = saved.input;
  const assumptions = saved.assumptions ?? defaultAssumptions;
  const price = input.pricing?.pricePerKwh ?? assumptions.pricePerKwh;
  const activation = input.pricing?.activationFee ?? 0;
  const energy = input.energyCosts;
  const pricingSource = input.pricing?.reference;
  const energySource = energy?.reference;
  const nominalPower = report.points * assumptions.pointKw;
  const location = input.establishment ? formatEstablishment(input.establishment) : "Estabelecimento não identificado";
  const sourceDate = (iso: string) => date.format(new Date(iso));
  const quote = input.quote?.points === report.points ? input.quote : undefined;

  return (
    <main className={`mx-auto max-w-4xl px-6 py-8 ${styles.report}`}>
      <div className="mb-6 flex flex-wrap items-center justify-between gap-3 print:hidden">
        <Link href="/" className="text-sm font-bold text-brand-purple underline">Voltar ao simulador</Link>
        <button
          type="button"
          onClick={() => window.print()}
          className="rounded-lg bg-brand-orange px-4 py-2 font-bold text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-purple"
        >
          Imprimir ou salvar em PDF
        </button>
        <p className="w-full text-sm">Antes de compartilhar a ficha, confirme a autorização do estabelecimento.</p>
      </div>

      <article aria-labelledby="report-title" className={`overflow-hidden rounded-2xl border border-mist/20 bg-ink/75 ${styles.sheet}`}>
        <header className={`border-b border-mist/20 p-6 sm:p-8 ${styles.header}`}>
          <p className="font-bold text-brand-orange">Elyo</p>
          <h1 id="report-title" className="mt-2 text-3xl font-bold">Ficha de pré-diagnóstico</h1>
          <p className="mt-2">{location} · {report.points} pontos</p>
          <p className="mt-2 text-sm">
            Simulação salva em <time dateTime={saved.createdAt}>{time.format(new Date(saved.createdAt))}</time>
            {" · "}Motor v{saved.engineVersion}
          </p>
          <p className="mt-1 break-all text-xs">Identificador {saved.id}</p>
          {!saved.report && (
            <p className="mt-3 text-sm">
              Ficha reconstruída para um registro anterior à exportação, com as premissas disponíveis e a escala inicial.
            </p>
          )}
        </header>

        <section aria-labelledby="site-title" className={`p-6 sm:p-8 ${styles.section}`}>
          <h2 id="site-title" className="text-lg font-bold">Local e configuração</h2>
          <dl className="mt-4 grid gap-4 sm:grid-cols-2">
            <Detail label="Vagas aproveitáveis">{input.usableSpots} · Informação do estabelecimento</Detail>
            <Detail label="Acesso e circulação">{input.accessCondition ? accessConditions[input.accessCondition] : "A confirmar"}</Detail>
            <Detail label="Visitas de veículos elétricos">
              {metric(input.plugInVisitsPerDay, "visitas/dia")}
              {input.demandOrigin && ` · ${demandOrigins[input.demandOrigin]}`}
            </Detail>
            <Detail label="Potência disponível no pico">
              {metric(input.totalKw, "kW")}
              {input.powerOrigin && ` · ${powerOrigins[input.powerOrigin]}`}
            </Detail>
            <Detail label="Potência prevista dos carregadores">
              {metric(assumptions.pointKw, "kW por ponto")} · {metric(nominalPower, "kW nominais simultâneos")}
            </Detail>
            <Detail label="Uso das vagas">
              {assumptions.hoursOpen} h abertas por dia · {assumptions.hoursPerVisit} h por visita · {assumptions.daysOpen} dias abertos por mês
            </Detail>
            <Detail label="Energia desejada por recarga">{metric(assumptions.desiredKwh, "kWh")}</Detail>
            <Detail label="Limite de potência do veículo">{metric(assumptions.vehicleKw, "kW")}</Detail>
          </dl>
        </section>

        <section aria-labelledby="assessment-title" className={`p-6 sm:p-8 ${styles.section}`}>
          <h2 id="assessment-title" className="text-lg font-bold">Triagem preliminar</h2>
          <ul className="mt-4 grid gap-3 sm:grid-cols-2">
            {report.assessment.map(({ id, title, status, reason, action }) => (
              <li key={id} className={`rounded-xl border border-mist/20 p-4 ${styles.card}`}>
                <h3 className="font-bold">{title}</h3>
                <p className="mt-1 text-sm font-medium text-brand-purple">{viabilityStates[status]}</p>
                <p className="mt-2 text-sm">{reason}</p>
                <p className="mt-2 text-sm"><strong>Próxima ação.</strong> {action}</p>
              </li>
            ))}
          </ul>
        </section>

        <section aria-labelledby="economics-title" className={`p-6 sm:p-8 ${styles.section} ${styles.economics}`}>
          <h2 id="economics-title" className="text-lg font-bold">Projeção econômica</h2>
          <dl className="mt-4 grid gap-4 sm:grid-cols-2">
            <Detail label={quote ? "Obra cotada" : "Obra estimada"}>
              {quote ? formatQuoteMoney(report.capex) : formatBRL(report.capex)}
            </Detail>
            <Detail label="Orçamento informado">{formatBRL(input.budget)}</Detail>
            <Detail label="Meta de retorno">{input.targetMonths} meses</Detail>
            {!report.blocked && (
              <>
                <Detail label="Recargas necessárias para a meta">
                  {report.requiredSessionsPerMonth === null ? "Sem meta finita neste cenário" : `${report.requiredSessionsPerMonth} recargas/mês`}
                </Detail>
                <Detail label="Adesão exigida">{report.requiredAdoption === null ? "A confirmar" : percent(report.requiredAdoption)}</Detail>
                <Detail label="Investimento máximo para a meta a 30% de adesão">
                  {report.maxInvestment === null ? "Aguardando dados de demanda" : formatBRL(report.maxInvestment)}
                </Detail>
              </>
            )}
          </dl>
          {report.blocked ? (
            <p className="mt-4 text-sm">Projeção bloqueada por vagas insuficientes.</p>
          ) : (
            <div className="mt-4 overflow-x-auto">
              <table className="w-full border-collapse text-left text-sm">
                <thead>
                  <tr className="border-b border-mist/30">
                    <th scope="col" className="p-2">Adesão</th>
                    <th scope="col" className="p-2">Saldo mensal</th>
                    <th scope="col" className="p-2">Retorno</th>
                    <th scope="col" className="p-2">Alertas</th>
                  </tr>
                </thead>
                <tbody>
                  {report.scenarios.map(({ adoption, projection, alerts }) => (
                    <tr key={adoption} className="border-b border-mist/20 align-top">
                      <th scope="row" className="p-2">{percent(adoption)}</th>
                      <td className="p-2">{projection ? formatBRL(projection.monthlyBalance) : "Pendente"}</td>
                      <td className="p-2">{projection ? formatMonths(projection.paybackMonths) : "Pendente"}</td>
                      <td className="p-2">{alerts.length ? alerts.map(flagLabel).join(" · ") : "—"}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>

        <section aria-labelledby="sources-title" className={`p-6 sm:p-8 ${styles.section}`}>
          <h2 id="sources-title" className="text-lg font-bold">Premissas e fontes</h2>
          <dl className="mt-4 grid gap-4">
            <Detail label="Preço de venda">
              {formatCostPerKwh.format(price)}/kWh e {formatCostPerKwh.format(activation)} por ativação.
              {pricingSource ? (
                <>
                  {" "}Referência pública de <a className="underline" href={pricingSource.url}>{pricingSource.publisher} · {pricingSource.station}</a>.
                  {" "}Consulta em {sourceDate(pricingSource.collectedAt)}.
                  {pricingSource.publishedDate && ` Atualização informada em ${pricingSource.publishedDate}.`}
                  {pricingSource.activationFee === null && " A fonte não informa taxa de ativação."}
                </>
              ) : input.pricing ? " Valor usado no formulário." : " Hipótese do estudo."}
            </Detail>
            <Detail label="Custo variável por kWh vendido">
              {formatCostPerKwh.format(energy ? energy.basePerKwh + energy.extrasPerKwh : assumptions.energyAndFeesPerKwh)}/kWh.
              {energy && ` Base de ${formatCostPerKwh.format(energy.basePerKwh)} e adicionais de ${formatCostPerKwh.format(energy.extrasPerKwh)} por kWh.`}
              {energySource ? (
                <>
                  {" "}Tarifa-base da <a className="underline" href={energySource.url}>Neoenergia Pernambuco · B3 convencional</a>.
                  {" "}Vigência de {isoDate(energySource.validFrom)} a {isoDate(energySource.validUntil)}. Consulta em {sourceDate(energySource.collectedAt)}.
                </>
              ) : energy ? " Valores usados no formulário." : " Hipótese do estudo."}
            </Detail>
            {quote && (
              <Detail label="Proposta aplicada">
                {quote.provider} · Registrada em {sourceDate(quote.createdAt)}.
                {quote.scope && <p className="mt-1 whitespace-pre-wrap break-words">{quote.scope}</p>}
              </Detail>
            )}
            <Detail label="Custos fixos e margem de estacionamento">
              {quote
                ? `${formatQuoteMoney(quote.monthlyFixedCost)}/mês de custos fixos da alternativa.`
                : `${formatBRL(assumptions.fixedPerSite)}/mês por local e ${formatBRL(assumptions.fixedPerPoint)}/mês por ponto.`}
              {" "}Margem de estacionamento perdida de {formatBRL(assumptions.lostParkingMargin)}/mês.
            </Detail>
            <Detail label="Origem das premissas operacionais">
              Horário, permanência, dias abertos, potência nominal e perfil de recarga são hipóteses da simulação.
              {!quote && " Custos fixos e valor da obra também são estimados."}
            </Detail>
          </dl>
        </section>
      </article>
      <OperatorFeedbackPanel saved={saved} />
      <QuotePanel saved={saved} points={report.points} />
      <OperationsPanel saved={saved} capex={report.capex} blocked={report.blocked} />
    </main>
  );
}
