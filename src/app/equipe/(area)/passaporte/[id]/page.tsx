import { notFound, redirect } from "next/navigation";
import OutcomeForm from "@/components/OutcomeForm";
import PassportCostForm from "@/components/PassportCostForm";
import PassportUpdateForm from "@/components/PassportUpdateForm";
import PassportView from "@/components/PassportView";
import type { DataPoint, DataStatus } from "@/lib/passport";
import { outcomeStatusLabels, type OutcomeStatus } from "@/lib/outcome";
import { totalCosts, type CostStage } from "@/lib/passport-costs";
import {
  costStageLabels,
  fieldLabels,
  formatPointValue,
  statusLabels,
} from "@/lib/passport-labels";
import { loadPassportRecord } from "@/lib/passport-record";
import { createServerSupabase } from "@/lib/supabase";
import { getTeamUser } from "@/lib/team-session";
import { FILES_BUCKET } from "@/lib/uploads";

type PageProps = { params: Promise<{ id: string }> };

type HistoryRow = {
  id: string;
  field: string;
  previous_value: DataPoint["value"];
  previous_status: DataStatus;
  new_value: DataPoint["value"];
  new_status: DataStatus;
  changed_by_email: string;
  changed_at: string;
};

type CostRow = {
  id: string;
  stage: CostStage;
  minutes: number | null;
  amount: number | null;
  recorded_by_email: string;
  created_at: string;
};

type OutcomeRow = {
  id: string;
  status: OutcomeStatus;
  reason: string | null;
  recorded_by_email: string;
  created_at: string;
  operators: { name: string } | null;
};

type AdvanceRow = { operator_id: string; operators: { name: string } | null };

const cellClass = "border-t border-mist/15 p-3 align-top";

function formatDateTime(iso: string): string {
  return new Date(iso).toLocaleString("pt-BR", {
    timeZone: "America/Recife",
    dateStyle: "short",
    timeStyle: "short",
  });
}

function formatMoney(amount: number): string {
  return amount.toLocaleString("pt-BR", { style: "currency", currency: "BRL" });
}

function describe(value: DataPoint["value"], status: DataStatus): string {
  return `${formatPointValue(value)} (${statusLabels[status].text})`;
}

export default async function TeamPassportPage({ params }: PageProps) {
  if (!(await getTeamUser())) redirect("/equipe/login");
  const { id } = await params;

  const record = await loadPassportRecord(id);
  if (!record) notFound();

  const supabase = createServerSupabase();
  const [history, costs, contact, files, outcomes, advances] = await Promise.all([
    supabase
      .from("passport_history")
      .select("id, field, previous_value, previous_status, new_value, new_status, changed_by_email, changed_at")
      .eq("establishment_id", id)
      .order("changed_at", { ascending: false }),
    supabase
      .from("passport_costs")
      .select("id, stage, minutes, amount, recorded_by_email, created_at")
      .eq("establishment_id", id)
      .order("created_at"),
    supabase
      .from("contacts")
      .select("name, role, phone, email")
      .eq("establishment_id", id)
      .maybeSingle(),
    supabase.storage.from(FILES_BUCKET).list(id, { limit: 100 }),
    supabase
      .from("outcomes")
      .select("id, status, reason, recorded_by_email, created_at, operators(name)")
      .eq("establishment_id", id)
      .order("created_at", { ascending: false }),
    supabase
      .from("decisions")
      .select("operator_id, operators(name)")
      .eq("establishment_id", id)
      .eq("decision", "advance"),
  ]);
  if (outcomes.error) throw outcomes.error;
  if (advances.error) throw advances.error;
  const outcomeRows = (outcomes.data ?? []) as unknown as OutcomeRow[];
  const advancedOperators = [
    ...new Map(
      ((advances.data ?? []) as unknown as AdvanceRow[]).map((row) => [
        row.operator_id,
        { id: row.operator_id, name: row.operators?.name ?? "Operador" },
      ]),
    ).values(),
  ];
  if (contact.error) throw contact.error;
  if (files.error) throw files.error;
  const fileLinks = await Promise.all(
    files.data.map(async (file) => {
      const signed = await supabase.storage
        .from(FILES_BUCKET)
        .createSignedUrl(`${id}/${file.name}`, 600);
      return { name: file.name, url: signed.data?.signedUrl ?? null };
    }),
  );
  if (history.error) throw history.error;
  if (costs.error) throw costs.error;
  const historyRows = (history.data ?? []) as HistoryRow[];
  const costRows = ((costs.data ?? []) as CostRow[]).map((row) => ({
    ...row,
    amount: row.amount === null ? null : Number(row.amount),
  }));
  const total = totalCosts(costRows);

  return (
    <>
      <PassportView
        name={record.name}
        passport={record.passport}
        updatedAt={record.lastChange?.changedAt ?? record.createdAt}
        verifiedBy={record.lastChange?.changedByEmail}
      />
      <div className="print:hidden">
        <PassportUpdateForm id={id} passport={record.passport} />

        <section aria-labelledby="contact-title" className="mx-auto max-w-5xl px-6 pb-16">
          <h2 id="contact-title" className="text-lg font-bold text-brand-orange">
            Contato do decisor
          </h2>
          {contact.data ? (
            <dl className="mt-3 grid gap-3 text-sm md:grid-cols-4">
              {[
                ["Nome", contact.data.name],
                ["Cargo", contact.data.role],
                ["Telefone", contact.data.phone],
                ["E-mail", contact.data.email],
              ].map(([label, value]) => (
                <div key={label}>
                  <dt className="text-mist/70">{label}</dt>
                  <dd className="font-bold">{value ?? "Não informado"}</dd>
                </div>
              ))}
            </dl>
          ) : (
            <p className="mt-3 text-sm text-mist/70">Nenhum contato registrado.</p>
          )}
        </section>

        <section aria-labelledby="files-title" className="mx-auto max-w-5xl px-6 pb-16">
          <h2 id="files-title" className="text-lg font-bold text-brand-orange">
            Arquivos enviados
          </h2>
          {fileLinks.length === 0 ? (
            <p className="mt-3 text-sm text-mist/70">Nenhum arquivo enviado.</p>
          ) : (
            <ul className="mt-3 list-disc pl-5 text-sm">
              {fileLinks.map((file) => (
                <li key={file.name}>
                  {file.url ? (
                    <a href={file.url} target="_blank" rel="noreferrer" className="text-brand-purple underline">
                      {file.name}
                    </a>
                  ) : (
                    file.name
                  )}
                </li>
              ))}
            </ul>
          )}
          <p className="mt-2 text-xs text-mist/60">Os links valem por 10 minutos.</p>
        </section>

        <section aria-labelledby="outcome-title" className="mx-auto max-w-5xl px-6 pb-16">
          <h2 id="outcome-title" className="text-lg font-bold text-brand-orange">
            Desfecho
          </h2>
          {advancedOperators.length === 0 ? (
            <p className="mt-3 text-sm text-mist/70">
              Nenhum operador avançou neste local ainda.
            </p>
          ) : (
            <OutcomeForm establishmentId={id} operators={advancedOperators} />
          )}
          {outcomeRows.length > 0 && (
            <div className="mt-6 overflow-x-auto">
              <table className="w-full min-w-[40rem] text-left text-sm">
                <caption className="sr-only">Desfechos registrados</caption>
                <thead className="text-mist/70">
                  <tr>
                    <th scope="col" className="p-3">Data</th>
                    <th scope="col" className="p-3">Operador</th>
                    <th scope="col" className="p-3">Desfecho</th>
                    <th scope="col" className="p-3">Motivo</th>
                    <th scope="col" className="p-3">Registrado por</th>
                  </tr>
                </thead>
                <tbody>
                  {outcomeRows.map((row) => (
                    <tr key={row.id}>
                      <td className={cellClass}>{formatDateTime(row.created_at)}</td>
                      <td className={cellClass}>{row.operators?.name ?? "Operador"}</td>
                      <th scope="row" className={`${cellClass} font-medium`}>{outcomeStatusLabels[row.status]}</th>
                      <td className={cellClass}>{row.reason ?? "Sem motivo"}</td>
                      <td className={cellClass}>{row.recorded_by_email}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>

        <section aria-labelledby="history-title" className="mx-auto max-w-5xl px-6 pb-16">
          <h2 id="history-title" className="text-lg font-bold text-brand-orange">
            Histórico de alterações
          </h2>
          {historyRows.length === 0 ? (
            <p className="mt-3 text-sm text-mist/70">Nenhuma alteração registrada.</p>
          ) : (
            <div className="mt-3 overflow-x-auto">
              <table className="w-full min-w-[40rem] text-left text-sm">
                <thead className="text-mist/70">
                  <tr>
                    <th scope="col" className="p-3">Data</th>
                    <th scope="col" className="p-3">Dado</th>
                    <th scope="col" className="p-3">Antes</th>
                    <th scope="col" className="p-3">Depois</th>
                    <th scope="col" className="p-3">Quem alterou</th>
                  </tr>
                </thead>
                <tbody>
                  {historyRows.map((row) => (
                    <tr key={row.id}>
                      <td className={cellClass}>{formatDateTime(row.changed_at)}</td>
                      <th scope="row" className={`${cellClass} font-medium`}>{fieldLabels(row.field)}</th>
                      <td className={cellClass}>{describe(row.previous_value, row.previous_status)}</td>
                      <td className={cellClass}>{describe(row.new_value, row.new_status)}</td>
                      <td className={cellClass}>{row.changed_by_email}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>

        <section aria-labelledby="costs-title" className="mx-auto max-w-5xl px-6 pb-16">
          <h2 id="costs-title" className="text-lg font-bold text-brand-orange">
            Tempo e custo deste Passaporte
          </h2>
          <PassportCostForm id={id} />
          <div className="mt-6 overflow-x-auto">
            <table className="w-full min-w-[40rem] text-left text-sm">
              <caption className="sr-only">Tempo e custo por etapa</caption>
              <thead className="text-mist/70">
                <tr>
                  <th scope="col" className="p-3">Etapa</th>
                  <th scope="col" className="p-3">Tempo (min)</th>
                  <th scope="col" className="p-3">Custo</th>
                  <th scope="col" className="p-3">Registrado por</th>
                  <th scope="col" className="p-3">Data</th>
                </tr>
              </thead>
              <tbody>
                {costRows.map((row) => (
                  <tr key={row.id}>
                    <th scope="row" className={`${cellClass} font-medium`}>{costStageLabels[row.stage]}</th>
                    <td className={cellClass}>{row.minutes ?? "Não informado"}</td>
                    <td className={cellClass}>{row.amount === null ? "Não informado" : formatMoney(row.amount)}</td>
                    <td className={cellClass}>{row.recorded_by_email}</td>
                    <td className={cellClass}>{formatDateTime(row.created_at)}</td>
                  </tr>
                ))}
              </tbody>
              <tfoot>
                <tr className="font-bold">
                  <th scope="row" className={cellClass}>Total</th>
                  <td className={cellClass}>{total.minutes}</td>
                  <td className={cellClass}>{formatMoney(total.amount)}</td>
                  <td className={cellClass} colSpan={2} />
                </tr>
              </tfoot>
            </table>
          </div>
        </section>
      </div>
    </>
  );
}
