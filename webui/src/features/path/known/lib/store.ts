/** Per-user "Get known" data. The username must come from validateIdentity(). */
import "server-only";
import { readUserData, updateUserData } from "@/features/user-data/lib/user-data-store";
import { PATH_NAMESPACES } from "../../lib/store";
import type { KnownDoc } from "../types";
import { normalizeKnownDoc } from "./known";

export async function readKnown(username: string): Promise<KnownDoc> {
  return normalizeKnownDoc(await readUserData<unknown>(username, PATH_NAMESPACES.known, null));
}

export async function updateKnown(username: string, change: (doc: KnownDoc) => KnownDoc): Promise<void> {
  await updateUserData<unknown>(username, PATH_NAMESPACES.known, null, (stored) => change(normalizeKnownDoc(stored)));
}
