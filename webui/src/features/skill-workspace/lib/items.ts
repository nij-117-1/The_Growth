/**
 * What one skill's dashboard holds: an ordered list of item keys. Client-safe and pure.
 * A key is "app:<href>" for a page of this app, or "agent:<id>" for an agent.
 */
/** No limit on how many apps and agents one skill can hold. */
const MAX_KEY_LENGTH = 200;

/** Saved per user: master subject id to item keys. */
export type Workspaces = Record<string, string[]>;

export const appKey = (href: string) => `app:${href}`;
export const agentKey = (id: string) => `agent:${id}`;

/** Only in-app paths and plain agent ids are stored, so a saved key can never link elsewhere. */
export function isItemKey(value: unknown): value is string {
  if (typeof value !== "string" || value.length > MAX_KEY_LENGTH) return false;
  return /^app:\/(?!\/)[^\s\\]*$/.test(value) || /^agent:[^\s/\\]+$/.test(value);
}

export function normalizeWorkspaces(raw: unknown): Workspaces {
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) return {};
  const out: Workspaces = {};
  for (const [id, keys] of Object.entries(raw)) {
    if (Array.isArray(keys)) out[id] = [...new Set(keys.filter(isItemKey))];
  }
  return out;
}

/** Adds at the end, or removes. Adding twice changes nothing. */
export function setItem(keys: string[], key: string, on: boolean): string[] {
  return setItems(keys, [key], on);
}

/** Adds or removes several keys at once, keeping the order they were already in. */
export function setItems(keys: string[], changed: string[], on: boolean): string[] {
  if (!on) return keys.filter((other) => !changed.includes(other));
  const next = [...keys];
  for (const key of changed) if (!next.includes(key)) next.push(key);
  return next;
}
