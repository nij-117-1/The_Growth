// src/features/learning/conceptual-bridge/lib/options.ts
/**
 * Form options for the Conceptual Bridge Builder.
 */
import type { FieldOption } from "@/features/learning/explainer/components/fields";

export const abstractionDepthOptions: FieldOption[] = [
  { value: "surface", label: "Surface" },
  { value: "structural", label: "Structural" },
  { value: "systemic", label: "Systemic" },
];

const CONCEPT_PAIRS: [string, string][] = [
  ["Photosynthesis", "Blockchain"],
  ["Immune system", "Cybersecurity"],
  ["Jazz improvisation", "Agile development"],
  ["Ant colonies", "Distributed systems"],
  ["Compound interest", "Habit formation"],
  ["Tides", "Supply and demand"],
  ["Grammar", "Architecture"],
  ["Evolution", "Machine learning"],
];

/** One random pair of unrelated concepts, for the "Surprise me" button. */
export function randomConceptPair(): [string, string] {
  return CONCEPT_PAIRS[Math.floor(Math.random() * CONCEPT_PAIRS.length)];
}
