// src/features/practice/simulator/lib/store-file.ts
/**
 * File access for the simulator JSON stores (Node filesystem).
 *
 * - loadStoreDocument: a missing file gives an empty document. A damaged or unreadable file throws a
 *   UserFacingError that says nothing was changed. It never gives an empty document, so a later write
 *   cannot replace data that was not read.
 * - updateStoreDocument: read, change, and write under withFileLock (safe across processes), written
 *   with writeJsonAtomic. If the read fails or `change` throws, nothing is written.
 *
 * No "server-only" here so the test can use real files. Only the server-only stores import it.
 */
import { UserFacingError } from "../../../../lib/action-result";
import { readJsonFileStrict, withFileLock, writeJsonAtomic } from "../../../user-data/lib/json-file";
import { documentToJson, readStoreDocument, type StoreDocument } from "./store-core";

export const STORE_DAMAGED_MESSAGE = "Saved practice data could not be read. Nothing was changed.";

export async function loadStoreDocument<T>(
  file: string,
  key: string,
  parse: (raw: unknown) => T | null,
): Promise<StoreDocument<T>> {
  let data: unknown;
  try {
    data = await readJsonFileStrict<unknown>(file, null);
  } catch (error) {
    console.error("[practice-store] could not read file:", error);
    throw new UserFacingError(STORE_DAMAGED_MESSAGE);
  }
  try {
    return readStoreDocument(data, key, parse);
  } catch (error) {
    console.error("[practice-store] unexpected file shape:", error);
    throw new UserFacingError(STORE_DAMAGED_MESSAGE);
  }
}

/**
 * Runs `change` on the current document under the file lock. `change` returns the next document and
 * the result for the caller. The file is written only when the document object changed.
 */
export function updateStoreDocument<T, R>(
  file: string,
  key: string,
  parse: (raw: unknown) => T | null,
  change: (doc: StoreDocument<T>) => { doc: StoreDocument<T>; result: R },
): Promise<R> {
  return withFileLock(file, async () => {
    const doc = await loadStoreDocument(file, key, parse);
    const next = change(doc);
    if (next.doc !== doc) await writeJsonAtomic(file, documentToJson(next.doc));
    return next.result;
  });
}
