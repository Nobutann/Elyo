import type { KeyValueStorage } from "./storage";

export type LocalRecordStorage = KeyValueStorage & Pick<Storage, "key" | "length">;

export function listLocalRecords<T>(
  storage: LocalRecordStorage,
  prefix: string,
  parse: (raw: string | null) => T | null,
): T[] {
  const records: T[] = [];
  for (let index = 0; index < storage.length; index += 1) {
    const key = storage.key(index);
    if (!key?.startsWith(prefix)) continue;
    const record = parse(storage.getItem(key));
    if (record !== null) records.push(record);
  }
  return records;
}
