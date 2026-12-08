import type { SavedSimulation } from "@/lib/storage";
import { formatBRL } from "@/lib/results";
import { formatEstablishment } from "@/lib/site";
import { simulationReportUrl } from "@/lib/report";

type Props = {
  items: SavedSimulation[];
  onOpen: (item: SavedSimulation) => void;
};

export default function SavedList({ items, onOpen }: Props) {
  if (items.length === 0) return null;

  return (
    <section aria-labelledby="saved-title" className="mt-12">
      <h2 id="saved-title" className="text-2xl font-bold">
        Simulações salvas
      </h2>
      <ul className="mt-4 flex flex-col gap-3">
        {items.map((item) => (
          <li
            key={item.id}
            className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-mist/15 bg-ink/70 p-4 backdrop-blur"
          >
            <p className="text-sm">
              <time dateTime={item.createdAt} className="font-bold">
                {new Date(item.createdAt).toLocaleString("pt-BR")}
              </time>
              <span className="text-mist/70">
                {item.input.establishment && ` · ${formatEstablishment(item.input.establishment)}`}
                {" · "}
                {item.input.usableSpots} vagas, teto {formatBRL(item.input.budget)},{" "}
                {item.input.targetMonths} meses
                {item.report && ` · Escala salva de ${item.report.points} pontos`}
              </span>
            </p>
            <div className="flex flex-wrap items-center gap-3">
              <a href={simulationReportUrl(item.id)} target="_blank" rel="noopener" className="text-sm font-bold text-brand-purple underline">
                Abrir ficha
              </a>
              <button
                type="button"
                onClick={() => onOpen(item)}
                className="rounded-lg border border-brand-orange px-4 py-1.5 text-sm font-bold text-brand-orange transition hover:bg-brand-orange/15 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-purple focus-visible:ring-offset-2 focus-visible:ring-offset-ink"
              >
                Abrir simulação
              </button>
            </div>
          </li>
        ))}
      </ul>
    </section>
  );
}
