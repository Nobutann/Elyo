import type { AccessGrant } from "@/lib/passport-access";

export async function findAccessGrant(token: string): Promise<AccessGrant | null> {
  void token;
  // Os tokens nascem quando o operador decide avançar; até lá nenhum é válido
  return null;
}
