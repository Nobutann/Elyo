import type { DataStatus, Dimension, Passport } from "@/lib/passport";

export type GapResolver = "establishment" | "elyo" | "inspection";

export type Gap = {
  dimension: keyof Passport;
  field: string;
  status: DataStatus;
  resolver: GapResolver;
};

const resolvers: Record<string, GapResolver> = {
  availablePower: "inspection",
  networkCapacity: "inspection",
  nearbyChargers: "elyo",
  insideServiceRegion: "elyo",
  utility: "elyo",
  compatibleCharging: "elyo",
};

export function countStatuses(dimension: Dimension): Record<DataStatus, number> {
  const counts = { documented: 0, declared: 0, estimated: 0, unknown: 0 };
  for (const point of Object.values(dimension)) counts[point.status] += 1;
  return counts;
}

export function listGaps(passport: Passport): Gap[] {
  const isB3 = passport.technical_energy?.tariffGroup?.value === "B3";
  return (Object.keys(passport) as (keyof Passport)[])
    .filter((dimension) => dimension !== "operator_fit")
    .flatMap((dimension) =>
      Object.entries(passport[dimension] ?? {})
        .filter(([, point]) => point.status === "unknown" || point.status === "estimated")
        // Demanda contratada só existe no grupo A
        .filter(([field]) => !(field === "contractedDemand" && isB3))
        .map(([field, point]) => ({
          dimension,
          field,
          status: point.status,
          resolver: resolvers[field] ?? "establishment",
        })),
    );
}
