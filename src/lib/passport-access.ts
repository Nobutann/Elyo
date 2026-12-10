import type { NextStep } from "@/lib/passport";

export type AccessGrant = {
  establishmentId: string;
  decision: NextStep;
  acceptedAt: string | null;
};

export function canOpenFullPassport({
  isTeam,
  establishmentId,
  grant,
}: {
  isTeam: boolean;
  establishmentId: string;
  grant: AccessGrant | null;
}): boolean {
  if (isTeam) return true;
  return (
    grant !== null &&
    grant.establishmentId === establishmentId &&
    grant.decision === "advance" &&
    grant.acceptedAt !== null
  );
}
