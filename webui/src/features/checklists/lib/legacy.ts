/**
 * The old fixed trip checklist, saved under the "trip-checklist" namespace. Its ticks and own items
 * become one ordinary checklist the first time the new page reads them. The old file is left in place.
 */
import type { Checklist, Item, Section } from "./model";

const TRIP_SECTIONS: { title: string; items: { id: string; label: string }[] }[] = [
  { title: "Documents", items: [
    { id: "id-valid", label: "Passport or ID is valid for the whole trip and meets the entry rules" },
    { id: "visa", label: "Visa or entry permit checked on an official government site" },
    { id: "insurance", label: "Travel insurance bought and its emergency number saved" },
    { id: "copies", label: "Copies of documents kept apart from the originals" },
  ] },
  { title: "Money", items: [
    { id: "budget", label: "Budget written: travel, bed, food, local transport, spare" },
    { id: "two-ways", label: "Two ways to pay, kept in different places" },
    { id: "bank", label: "Checked card fees and whether the bank needs telling" },
  ] },
  { title: "Getting there", items: [
    { id: "bookings", label: "Tickets and bookings saved so they work offline" },
    { id: "connections", label: "Each connection has enough time, and you know the next option" },
    { id: "first-night", label: "Address of the first night written down, and how to get there" },
  ] },
  { title: "Health and safety", items: [
    { id: "advice", label: "Read your government's travel advice for the place" },
    { id: "medicine", label: "Medicines in hand luggage, with rules for carrying them checked" },
    { id: "emergency", label: "Local emergency number and your embassy contact noted" },
    { id: "shared", label: "Someone you trust has your plan and knows when to expect news" },
  ] },
  { title: "If something goes wrong", items: [
    { id: "cancel", label: "Know how to reach the airline or operator, and that you should keep receipts" },
    { id: "lost-card", label: "Saved the number to block a lost card" },
    { id: "lost-phone", label: "Key numbers written on paper in case the phone is lost" },
  ] },
];

const OWN_TITLE = "Your own items";

export interface LegacyTripState {
  /** Changed on reset, so a finished trip counts once. */
  id: string;
  ticked: string[];
  own: { id: string; label: string }[];
}

export function isLegacyTripState(value: unknown): value is LegacyTripState {
  const v = value as Partial<LegacyTripState> | null;
  return !!v && typeof v.id === "string" && Array.isArray(v.ticked) && Array.isArray(v.own);
}

/** Turns the old trip into one checklist. Its run id is the old id, so the activity entry is not repeated. */
export function legacyTripToChecklist(old: LegacyTripState): Checklist {
  const ticked = new Set(old.ticked);
  const toItem = (item: { id: string; label: string }): Item => ({ id: item.id, label: item.label, done: ticked.has(item.id) });
  const sections: Section[] = TRIP_SECTIONS.map((s) => ({
    id: `trip-${s.title.toLowerCase().replace(/[^a-z0-9]+/g, "-")}`,
    title: s.title,
    items: s.items.map(toItem),
    subsections: [],
  }));
  if (old.own.length > 0) {
    sections.push({
      id: "trip-own",
      title: OWN_TITLE,
      items: old.own.map((o) => toItem(o)),
      subsections: [],
    });
  }
  return { id: "trip-checklist", title: "Trip checklist", run: old.id, finished: 0, sections };
}
