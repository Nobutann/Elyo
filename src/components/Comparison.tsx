"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import OperatorCriteriaForm from "@/components/OperatorCriteriaForm";
import { buildComparisonRows, MAX_COMPARED, MIN_COMPARED } from "@/lib/comparison";
import { applyOperatorCriteria, type OperatorCriteria } from "@/lib/operator-criteria";
import { recommendNextStep, type DataPoint, type Passport } from "@/lib/passport";
import OutcomeLog from "@/components/OutcomeLog";
import {
  dimensionLabels,
  fieldLabels,
  nextStepLabels,
  statusLabels,
} from "@/lib/passport-labels";

type Establishment = { id: string; name: string; passport: Passport };
type Preview = { id: string; letter: string; title: string; passport: Passport };

function Cell({ point }: { point: DataPoint | null }) {
  const status = statusLabels[point?.status ?? "unknown"];
  const value = point?.value ?? null;
  const text =
    value === null
      ? "Sem informação"
      : typeof value === "boolean"
        ? value ? "Sim" : "Não"
        : String(value);

  return (
    <td className="border-t border-mist/15 p-3 align-top">
      <span className="block font-bold">{text}</span>
      <span className="block text-xs text-mist/60">
        <span aria-hidden="true">{status.symbol} </span>
        {status.text}
      </span>
      {point?.source && (
        <span className="block text-xs text-mist/60">Fonte: {point.source}</span>
      )}
    </td>
  );
}

export default function Comparison({ operatorId }: { operatorId?: string }) {
  const [establishments, setEstablishments] = useState<Establishment[] | null>(null);
  const [failed, setFailed] = useState(false);
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [criteria, setCriteria] = useState<OperatorCriteria | null>(null);

  useEffect(() => {
    if (!operatorId) return;
    fetch(`/api/operators/${operatorId}`)
      .then(async (response) => {
        if (!response.ok) throw new Error();
        const body = await response.json();
        setCriteria(body.operator.criteria);
      })
      .catch(() => setFailed(true));
  }, [operatorId]);

  useEffect(() => {
    fetch("/api/establishments")
      .then(async (response) => {
        if (!response.ok) throw new Error();
        const body = await response.json();
        setEstablishments(
          body.establishments.map((item: Preview) => ({
            id: item.id,
            name: `Local ${item.letter} · ${item.title}`,
            passport: item.passport,
          })),
        );
      })
      .catch(() => setFailed(true));
  }, []);

  function toggle(id: string) {
    setSelectedIds((ids) =>
      ids.includes(id) ? ids.filter((other) => other !== id) : [...ids, id],
    );
  }

  const selected = (establishments ?? [])
    .filter((item) => selectedIds.includes(item.id))
    .map((item) => ({
      ...item,
      passport: criteria ? applyOperatorCriteria(item.passport, criteria) : item.passport,
    }));
  const rows = buildComparisonRows(selected.map((item) => item.passport));

  return (
    <main className="mx-auto max-w-5xl px-6 pb-16">
      <h1 className="text-3xl font-bold md:text-4xl">Comparativo de locais</h1>
      <p className="mt-2 text-sm text-mist/70">
        Triagem preliminar. Não substitui vistoria, laudo, ART nem aprovação da
        distribuidora.
      </p>

      <details className="mt-6">
        <summary className="cursor-pointer font-bold text-brand-purple">
          {criteria ? `Critérios aplicados: ${criteria.name}` : "Aplicar critérios do operador"}
        </summary>
        <OperatorCriteriaForm onSubmit={setCriteria} />
      </details>

      {failed && (
        <p role="alert" className="mt-6 text-red-300">
          Não foi possível carregar os locais.
        </p>
      )}
      {!failed && establishments === null && (
        <p role="status" className="mt-6">Carregando...</p>
      )}

      {establishments && (
        <fieldset className="mt-6 rounded-2xl border border-mist/15 p-6">
          <legend className="px-2 text-lg font-bold text-brand-orange">
            Escolha de {MIN_COMPARED} a {MAX_COMPARED} locais
          </legend>
          {establishments.length === 0 && <p>Nenhum local cadastrado.</p>}
          {establishments.map((item) => (
            <div key={item.id} className="flex items-center justify-between gap-3 py-1">
              <label className="flex items-center gap-3">
                <input
                  type="checkbox"
                  checked={selectedIds.includes(item.id)}
                  disabled={!selectedIds.includes(item.id) && selectedIds.length >= MAX_COMPARED}
                  onChange={() => toggle(item.id)}
                  className="h-4 w-4 accent-brand-orange"
                />
                {item.name}
              </label>
              <Link href={`/passaporte/${item.id}`} className="text-sm text-brand-purple underline">
                Ver Passaporte
              </Link>
            </div>
          ))}
        </fieldset>
      )}

      {selected.length >= MIN_COMPARED && (
        <div className="mt-6 overflow-x-auto">
          <table className="w-full min-w-[40rem] text-left text-sm">
            <caption className="sr-only">Comparação dos locais escolhidos</caption>
            <thead>
              <tr>
                <th scope="col" className="p-3">Dado</th>
                {selected.map((item) => (
                  <th key={item.id} scope="col" className="p-3">{item.name}</th>
                ))}
              </tr>
              <tr>
                <th scope="row" className="p-3 text-brand-orange">Próximo passo</th>
                {selected.map((item) => (
                  <td key={item.id} className="p-3 font-bold text-brand-orange">
                    {nextStepLabels[recommendNextStep(item.passport).step].title}
                  </td>
                ))}
              </tr>
            </thead>
            <tbody>
              {rows.map((row) => (
                <tr key={`${row.dimension}-${row.field}`}>
                  <th scope="row" className="border-t border-mist/15 p-3 align-top font-medium">
                    {fieldLabels(row.field)}
                    <span className="block text-xs text-brand-purple">
                      {dimensionLabels[row.dimension]}
                    </span>
                  </th>
                  {row.points.map((point, index) => (
                    <Cell key={selected[index].id} point={point} />
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      {establishments && <OutcomeLog establishments={establishments} />}
    </main>
  );
}
