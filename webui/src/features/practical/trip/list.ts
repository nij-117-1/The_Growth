/** The fixed trip checklist and the pure rules for it. */

export const SECTIONS: { title: string; items: { id: string; label: string }[] }[] = [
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

export const MAX_OWN = 30;

export interface TripState {
  /** Changes on reset, so a finished trip counts once. */
  id: string;
  ticked: string[];
  own: { id: string; label: string }[];
}

export const OWN_TITLE = "Your own items";

export const allIds = (state: TripState) => [...SECTIONS.flatMap((s) => s.items.map((i) => i.id)), ...state.own.map((i) => i.id)];

export const isComplete = (state: TripState) => allIds(state).every((id) => state.ticked.includes(id));

export interface TripItem {
  id: string;
  label: string;
  /** The section title the item sits in (own items use OWN_TITLE). */
  section: string;
}

/** Every item in display order: the fixed sections first, then the person's own items. */
export const allItems = (state: TripState): TripItem[] => [
  ...SECTIONS.flatMap((s) => s.items.map((i) => ({ ...i, section: s.title }))),
  ...state.own.map((i) => ({ ...i, section: OWN_TITLE })),
];

/** The first item not yet ticked, in display order, or undefined when everything is ready. */
export const nextItem = (state: TripState): TripItem | undefined => allItems(state).find((i) => !state.ticked.includes(i.id));
