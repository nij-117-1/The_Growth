// src/features/gym/journey/lib/store.ts
/** The Goal Finder answers. The username must come from validateIdentity(). */
import "server-only";
import { readUserData, updateUserData } from "@/features/user-data/lib/user-data-store";
import { normalizeProfile, type GymProfile } from "./profile";

const NAMESPACE = "gym.profile";

export async function readProfile(username: string): Promise<GymProfile | null> {
  return normalizeProfile(await readUserData<unknown>(username, NAMESPACE, null));
}

export async function saveProfile(username: string, profile: GymProfile): Promise<void> {
  await updateUserData<unknown>(username, NAMESPACE, null, () => profile);
}
