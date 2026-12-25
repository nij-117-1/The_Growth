// src/features/agent-builder/lib/prebuilt-store.ts
/** Which prebuilt agents each user has switched on. All are off until chosen. Server only. */
import "server-only";
import { readUserData, updateUserData } from "@/features/user-data/lib/user-data-store";

const NAMESPACE = "agent-builder.prebuilt";

interface State {
  enabled: string[];
}

export async function enabledPrebuiltIds(username: string): Promise<Set<string>> {
  const state = await readUserData<Partial<State>>(username, NAMESPACE, {});
  return new Set(Array.isArray(state.enabled) ? state.enabled : []);
}

export async function setPrebuiltEnabled(username: string, id: string, enabled: boolean): Promise<void> {
  await updateUserData<Partial<State>>(username, NAMESPACE, {}, (current) => {
    const ids = new Set(Array.isArray(current.enabled) ? current.enabled : []);
    if (enabled) ids.add(id);
    else ids.delete(id);
    return { enabled: [...ids] };
  });
}
