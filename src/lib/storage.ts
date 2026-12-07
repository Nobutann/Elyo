import type { ValidForm } from "./validate";

export const ENGINE_VERSION = "1";
const KEY = "elyo:simulations";

export type KeyValueStorage = {
  getItem: (key: string) => string | null;
  setItem: (key: string, value: string) => void;
};

export type SavedSimulation = {
  id: string;
  createdAt: string;
  engineVersion: string;
  input: ValidForm;
};

export function createSimulationStore(storage: KeyValueStorage) {
  function readAll(): SavedSimulation[] {
    const raw = storage.getItem(KEY);
    if (raw === null) return [];
    try {
      const parsed: unknown = JSON.parse(raw);
      return Array.isArray(parsed) ? (parsed as SavedSimulation[]) : [];
    } catch {
      return [];
    }
  }

  return {
    list(): SavedSimulation[] {
      return readAll();
    },
    get(id: string): SavedSimulation | null {
      return readAll().find((s) => s.id === id) ?? null;
    },
    save(input: ValidForm): SavedSimulation {
      const saved: SavedSimulation = {
        id: crypto.randomUUID(),
        createdAt: new Date().toISOString(),
        engineVersion: ENGINE_VERSION,
        input,
      };
      // Mais recente primeiro; versões antigas nunca são sobrescritas.
      storage.setItem(KEY, JSON.stringify([saved, ...readAll()]));
      return saved;
    },
  };
}