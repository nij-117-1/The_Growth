/**
 * Pure logic for pinned pages. Storage and React live in hooks/usePins.ts.
 * Client-safe and import-free, so node:test can load it.
 */
export interface Pin {
  href: string;
  title: string;
}

export const MAX_PINS = 12;

/** Reads the stored value. Anything unreadable or malformed is dropped. */
export function parsePins(raw: string | null): Pin[] {
  if (!raw) return [];
  try {
    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    const seen = new Set<string>();
    return parsed
      .filter((item): item is Pin => {
        const pin = item as Partial<Pin> | null;
        if (typeof pin?.href !== "string" || typeof pin.title !== "string" || seen.has(pin.href)) return false;
        seen.add(pin.href);
        return true;
      })
      .slice(0, MAX_PINS);
  } catch {
    return [];
  }
}

/** Unpins a pinned page, otherwise adds it last. A full list stays as it is. */
export function togglePin(pins: Pin[], pin: Pin): Pin[] {
  if (pins.some((p) => p.href === pin.href)) return pins.filter((p) => p.href !== pin.href);
  if (pins.length >= MAX_PINS) return pins;
  return [...pins, { href: pin.href, title: pin.title }];
}

/** Pages only admins may see listed. */
export function isAdminHref(href: string): boolean {
  return /^\/(admin|agent-builder\/(admin-approvals|traces))(\/|$)/.test(href);
}
