"use client";

import { useState } from "react";
import SimulatorForm from "./SimulatorForm";
import ScaleResults from "./ScaleResults";
import { compareScales, type ScaleComparison } from "@/lib/results";
import { defaultAssumptions } from "@/lib/defaults";
import type { ValidForm } from "@/lib/validate";

type Outcome = {
  comparison: ScaleComparison[];
  budget: number;
  targetMonths: number;
};

export default function Simulator() {
  const [outcome, setOutcome] = useState<Outcome | null>(null);

  function handleSubmit(v: ValidForm) {
    setOutcome({
      comparison: compareScales({
        ...defaultAssumptions,
        plugInVisitsPerDay: v.plugInVisitsPerDay,
        totalKw: v.totalKw,
        budget: v.budget,
        usableSpots: v.usableSpots,
        targetMonths: v.targetMonths,
      }),
      budget: v.budget,
      targetMonths: v.targetMonths,
    });
  }

  return (
    <>
      <SimulatorForm onSubmit={handleSubmit} onInvalid={() => setOutcome(null)} />
      {outcome && <ScaleResults {...outcome} />}
    </>
  );
}