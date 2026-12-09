"use client";

import { useEffect, useMemo, useState } from "react";
import SimulatorForm from "./SimulatorForm";
import ScaleResults from "./ScaleResults";
import SavedList from "./SavedList";
import { runSimulation, type SimulationOutcome } from "@/lib/simulation";
import { defaultAssumptions } from "@/lib/defaults";
import { toRawForm, type ValidForm } from "@/lib/validate";
import { createSimulationStore, isSimulationStorageKey, type SavedSimulation } from "@/lib/storage";
import { createSimulationReport, simulationReportUrl } from "@/lib/report";
import { scales } from "@/lib/results";

export default function Simulator() {
  const [outcome, setOutcome] = useState<SimulationOutcome | null>(null);
  const [formKey, setFormKey] = useState(0);
  const [opened, setOpened] = useState<SavedSimulation | null>(null);
  const [versionId, setVersionId] = useState<string>();
  const [selectedPoints, setSelectedPoints] = useState(scales[0]);
  const [savedReportId, setSavedReportId] = useState<string | null>(null);
  const [saveFailed, setSaveFailed] = useState(false);

  const [saved, setSaved] = useState<SavedSimulation[]>([]);

  const store = useMemo(
    () => (typeof window === "undefined" ? null : createSimulationStore(window.localStorage)),
    [],
  );

  useEffect(() => {
    if (!store) return;
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setSaved(store.list());
    function handleStorage(event: StorageEvent) {
      if (store && isSimulationStorageKey(event.key)) setSaved(store.list());
    }
    window.addEventListener("storage", handleStorage);
    return () => window.removeEventListener("storage", handleStorage);
  }, [store]);

  function handleSubmit(v: ValidForm) {
    setOutcome(runSimulation({
      ...v,
      ...(opened?.input.quote && { quote: opened.input.quote }),
    }, opened?.assumptions));
    setSavedReportId(null);
    setSaveFailed(false);
  }

  function handleSave() {
    if (!store || !outcome) return;
    try {
      const report = createSimulationReport(outcome, selectedPoints);
      const item = store.save(outcome.input, outcome.assumptions, report, versionId);
      setSaved(store.list());
      setSavedReportId(item.id);
      setVersionId(item.id);
      setSaveFailed(false);
    } catch {
      setSavedReportId(null);
      setSaveFailed(true);
    }
  }

  function handleOpen(item: SavedSimulation) {
    setOpened(item);
    setVersionId(item.id);
    setFormKey((k) => k + 1);
    setOutcome(runSimulation(item.input, item.assumptions));
    setSelectedPoints(item.report?.points ?? scales[0]);
    setSavedReportId(item.id);
    setSaveFailed(false);
  }

  return (
    <>
      <SimulatorForm
        key={formKey}
        initialValues={opened ? toRawForm(opened.input) : undefined}
        initialReference={opened?.input.pricing?.reference}
        initialEnergyReference={opened?.input.energyCosts?.reference}
        defaultPrice={opened?.assumptions?.pricePerKwh ?? defaultAssumptions.pricePerKwh}
        defaultEnergyAndFees={opened?.assumptions?.energyAndFeesPerKwh ?? defaultAssumptions.energyAndFeesPerKwh}
        onSubmit={handleSubmit}
        onInvalid={() => setOutcome(null)}
      />

      {outcome && (
        <>
          <ScaleResults
            comparison={outcome.comparison}
            input={outcome.input}
            assumptions={outcome.assumptions}
            selectedPoints={selectedPoints}
            onSelectPoints={(points) => {
              setSelectedPoints(points);
              setSavedReportId(null);
            }}
          />
          <div className="mt-8 flex flex-wrap items-center gap-4">
            <button
              type="button"
              onClick={handleSave}
              className="rounded-lg border border-brand-purple px-6 py-3 font-bold text-brand-purple transition hover:bg-brand-purple/15 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-orange focus-visible:ring-offset-2 focus-visible:ring-offset-ink"
            >
              Salvar simulação
            </button>
            {savedReportId && (
              <a href={simulationReportUrl(savedReportId)} target="_blank" rel="noopener" className="text-sm font-bold text-brand-purple underline">
                Abrir ficha salva
              </a>
            )}
            <span role="status" className="sr-only">{savedReportId && "Ficha disponível no histórico."}</span>
            {saveFailed && <p role="alert" className="text-sm text-red-300">O navegador não conseguiu salvar a simulação.</p>}
          </div>
        </>
      )}

      <SavedList items={saved} onOpen={handleOpen} />
    </>
  );
}
