// src/features/learning/memory-helper/lib/examples.ts
/**
 * Ready-made inputs for the empty state. Tapping one fills the form and runs it,
 * so a first-time user gets a real result in one tap.
 */
import type { MemoryRequestFormValues } from "../types";

export interface MemoryExample {
  /** Short button label. */
  label: string;
  values: MemoryRequestFormValues;
}

export const memoryExamples: readonly MemoryExample[] = [
  {
    label: "The 8 planets",
    values: {
      topic: "The 8 planets in order: Mercury, Venus, Earth, Mars, Jupiter, Saturn, Uranus, Neptune",
      technique: "Acronyms",
    },
  },
  {
    label: "Spanish ser, estar, ir",
    values: {
      topic: "Spanish verbs: ser (to be, for permanent traits), estar (to be, for states and places), ir (to go)",
      technique: "Keyword Method",
    },
  },
];
