/** Per-user career data. The username must come from validateIdentity(). */
import "server-only";
import { readUserData, updateUserData } from "@/features/user-data/lib/user-data-store";
import type { CareerDoc } from "../types";
import { normalizeCareer } from "./board";

const NAMESPACE = "career.board";

export async function readCareer(username: string): Promise<CareerDoc> {
  return normalizeCareer(await readUserData<unknown>(username, NAMESPACE, null));
}

export async function updateCareer(username: string, change: (doc: CareerDoc) => CareerDoc): Promise<CareerDoc> {
  const next = await updateUserData<unknown>(username, NAMESPACE, null, (stored) => change(normalizeCareer(stored)));
  return next as CareerDoc;
}
