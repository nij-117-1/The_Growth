/**
 * The daily-life places the Situation engine and the Trainer work through, in teaching order.
 * The order is fixed, so progress means the same thing from one day to the next. Pure data.
 */
export interface Place {
  id: string;
  title: string;
  /** What the learner can do after practising here. */
  canDo: string;
}

export const PLACES: readonly Place[] = [
  { id: "greetings", title: "Meeting people", canDo: "greet, introduce yourself and say goodbye" },
  { id: "home", title: "At home", canDo: "name everyday things and talk about your routine" },
  { id: "street", title: "Street and directions", canDo: "ask the way and understand the answer" },
  { id: "transport", title: "Bus and train", canDo: "buy a ticket and find the right platform" },
  { id: "cafe", title: "Café and restaurant", canDo: "order, ask about food and pay" },
  { id: "shop", title: "Shop and market", canDo: "ask a price and buy something" },
  { id: "pharmacy", title: "Doctor and pharmacy", canDo: "describe a problem and follow advice" },
  { id: "work", title: "At work", canDo: "handle small talk, requests and meeting times" },
  { id: "bank", title: "Bank and post office", canDo: "handle money, forms and parcels" },
  { id: "phone", title: "Phone and messages", canDo: "answer a call and reply to a message" },
  { id: "housing", title: "Renting and neighbours", canDo: "ask about rent and report a problem" },
  { id: "emergency", title: "Emergencies", canDo: "ask for help and say what happened" },
];

export function findPlace(id: string): Place | undefined {
  return PLACES.find((place) => place.id === id);
}
