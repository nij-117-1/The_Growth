/** Progress through the places and the next stop to suggest. Pure. */
import { PLACES, type Place } from "../../shared/places";

/** How many of the places have been practised. */
export function practisedCount(practised: readonly string[]): number {
  return PLACES.filter((place) => practised.includes(place.id)).length;
}

/**
 * The next stop: the first place after the current one in teaching order that is not practised
 * yet, wrapping round to the start of the list. With no current place, the first unpractised one.
 * The current place is never returned, even when everything else is practised.
 */
export function nextPlace(practised: readonly string[], currentId?: string): Place | undefined {
  const current = currentId ? PLACES.findIndex((place) => place.id === currentId) : -1;
  const start = current + 1;
  const order = [...PLACES.slice(start), ...PLACES.slice(0, start)].filter((place) => place.id !== currentId);
  return order.find((place) => !practised.includes(place.id)) ?? order[0];
}
