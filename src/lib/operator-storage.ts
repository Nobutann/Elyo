export type SavedOperator = { name: string; accessKey: string };

const PREFIX = "elyo-operator:";

export function operatorStorageKey(operatorId: string): string {
  return `${PREFIX}${operatorId}`;
}

export function readSavedOperator(raw: string | null): SavedOperator | null {
  if (!raw) return null;
  try {
    const value = JSON.parse(raw);
    if (typeof value?.name === "string" && typeof value?.accessKey === "string" && value.accessKey) {
      return { name: value.name, accessKey: value.accessKey };
    }
  } catch {
    return null;
  }
  return null;
}

export function listSavedOperators(
  keys: string[],
  read: (key: string) => string | null,
): ({ id: string } & SavedOperator)[] {
  return keys
    .filter((key) => key.startsWith(PREFIX))
    .flatMap((key) => {
      const saved = readSavedOperator(read(key));
      return saved ? [{ id: key.slice(PREFIX.length), ...saved }] : [];
    })
    .sort((a, b) => a.name.localeCompare(b.name, "pt-BR"));
}
