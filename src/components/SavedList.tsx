import type { SavedSimulation } from "@/lib/storage";
import { formatBRL } from "@/lib/results";

type Props = {
  items: SavedSimulation[];
  onOpen: (item: SavedSimulation) => void;
};

export default function SavedList({ items, onOpen }: Props) {
  if (items.length === 0) return null;

  return (
    <section aria-labelledby="saved-title">
      <h2 id="saved-title">Simulações salvas</h2>
      <ul>
        {items.map((item) => (
          <li key={item.id}>
            <time dateTime={item.createdAt}>
              {new Date(item.createdAt).toLocaleString("pt-BR")}
            </time>
            {" · "}
            {item.input.usableSpots} vagas, teto {formatBRL(item.input.budget)},{" "}
            {item.input.targetMonths} meses{" "}
            <button type="button" onClick={() => onOpen(item)}>
              Abrir
            </button>
          </li>
        ))}
      </ul>
    </section>
  );
}