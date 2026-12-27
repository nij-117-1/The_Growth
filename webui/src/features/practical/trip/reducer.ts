/** Pure rules for the trip checklist: the input schema and how one change updates the saved state. No server imports, so it runs in plain Node. */
import { z } from "zod";
import { MAX_OWN, allIds, type TripState } from "./list";

export const emptyTrip = (): TripState => ({ id: "first", ticked: [], own: [] });

export const tripChange = z.discriminatedUnion("type", [
  z.object({ type: z.literal("tick"), item: z.string().max(64), on: z.boolean() }),
  z.object({ type: z.literal("add"), label: z.string().trim().min(1).max(120) }),
  z.object({ type: z.literal("remove"), item: z.string().max(64) }),
  z.object({ type: z.literal("reset") }),
]);
export type TripChange = z.infer<typeof tripChange>;

/** Applies one validated change. `newId` is used only for a new own item or a new trip (reset). */
export function applyTripChange(state: TripState, change: TripChange, newId: () => string): TripState {
  if (change.type === "reset") return { id: newId(), ticked: [], own: state.own };
  if (change.type === "add") {
    return state.own.length >= MAX_OWN ? state : { ...state, own: [...state.own, { id: newId(), label: change.label }] };
  }
  if (change.type === "remove") {
    return { ...state, own: state.own.filter((i) => i.id !== change.item), ticked: state.ticked.filter((id) => id !== change.item) };
  }
  if (!allIds(state).includes(change.item)) return state;
  const rest = state.ticked.filter((id) => id !== change.item);
  return { ...state, ticked: change.on ? [...rest, change.item] : rest };
}
