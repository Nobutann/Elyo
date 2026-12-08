import type { Metadata } from "next";
import SimulationReportView from "@/components/SimulationReport";

export const metadata: Metadata = {
  title: "Elyo | Ficha de pré-diagnóstico",
};

export default async function ReportPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return <SimulationReportView key={id} id={id} />;
}
