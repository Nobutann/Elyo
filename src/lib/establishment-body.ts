import {
  emptyEstablishmentForm,
  type EstablishmentFormValues,
} from "@/lib/establishment";

export function readEstablishmentForm(
  body: unknown,
): EstablishmentFormValues | null {
  if (typeof body !== "object" || body === null || Array.isArray(body)) {
    return null;
  }

  const input = body as Record<string, unknown>;
  const form: Record<string, unknown> = {};

  for (const [key, empty] of Object.entries(emptyEstablishmentForm)) {
    if (typeof input[key] !== typeof empty) return null;
    form[key] = input[key];
  }

  return form as EstablishmentFormValues;
}