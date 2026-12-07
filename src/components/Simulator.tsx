"use client";

import { useEffect, useMemo, useState } from "react";
import SimulatorForm from "./SimulatorForm";
import ScaleResults from "./ScaleResults";
import SavedList from "./SavedList";
import { compareScales, type ScaleComparison } from "@/lib/results";
import { defaultAssumptions } from "@/lib/defaults";
import { toRawForm, type ValidForm } from "@/lib/validate";
import { createSimulationStore, type SavedSimulation } from "@/lib/storage";

type Outcome = {
  input: ValidForm;
  comparison: ScaleComparison[];
};

function run(v: ValidForm): Outcome {
  return {
    input: v,
    comparison: compareScales({
      ...defaultAssumptions,
      plugInVisitsPerDay: v.plugInVisitsPerDay,
      totalKw: v.totalKw,
      budget: v.budget,
      usableSpots: v.usableSpots,
      targetMonths: v.targetMonths,
    }),
  };
}

export default function Simulator() {
  const [outcome, setOutcome] = useState<Outcome | null>(null);
  const [formKey, setFormKey] = useState(0);
  const [opened, setOpened] = useState<ValidForm | null>(null);
  const [justSaved, setJustSaved] = useState(false);

 const [saved, setSaved] = useState<SavedSimulation[]>([]);

  const store = useMemo(
    () => (typeof window === "undefined" ? null : createSimulationStore(window.localStorage)),
    [],
  );

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    if (store) setSaved(store.list());
  }, [store]);

  function handleSubmit(v: ValidForm) {
    setOutcome(run(v));
    setJustSaved(false);
  }

  function handleSave() {
    if (!store || !outcome) return;
    store.save(outcome.input);
    setSaved(store.list());
    setJustSaved(true);
  }

  function handleOpen(item: SavedSimulation) {
    setOpened(item.input);
    setFormKey((k) => k + 1);
    setOutcome(run(item.input));
    setJustSaved(false);
  }

  return (
    <>
      <SimulatorForm
        key={formKey}
        initialValues={opened ? toRawForm(opened) : undefined}
        onSubmit={handleSubmit}
        onInvalid={() => setOutcome(null)}
      />

      {outcome && (
        <>
          <ScaleResults
            comparison={outcome.comparison}
            budget={outcome.input.budget}
            targetMonths={outcome.input.targetMonths}
          />
          <div className="mt-8 flex flex-wrap items-center gap-4">
            <button
              type="button"
              onClick={handleSave}
              className="rounded-lg border border-brand-purple px-6 py-3 font-bold text-brand-purple transition hover:bg-brand-purple/15 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-orange focus-visible:ring-offset-2 focus-visible:ring-offset-ink"
            >
              Salvar simulação
            </button>
            {justSaved && (
              <p role="status" className="text-sm text-emerald-300">
                Simulação salva.
              </p>
            )}
          </div>
        </>
      )}

      <SavedList items={saved} onOpen={handleOpen} />
    </>
  );
}