import { getChargingReferences } from "@/lib/charging-references-cache";

export const dynamic = "force-dynamic";

export async function GET() {
  return Response.json(await getChargingReferences());
}
