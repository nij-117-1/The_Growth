// src/features/linguistic/language-tester/lib/options.ts
/**
 * Form option lists for the Language Tester tools.
 */
import type { FieldOption } from "@/features/learning/explainer/components/fields";
import { presetOptions, withRandom } from "@/lib/random-choice";
import type { Direction, Pair } from "../types";

export const scenarioOptions: FieldOption[] = withRandom(
  presetOptions([
    "Booking a hotel room",
    "At the pharmacy",
    "Ordering food at a café",
    "A job interview",
    "Asking for directions",
    "Shopping for clothes",
    "A doctor's appointment",
    "Negotiating a rent",
  ]),
);

export const personaOptions: FieldOption[] = withRandom(
  presetOptions([
    "A business traveler",
    "A nurse",
    "A curious student",
    "A tourist in a hurry",
    "A shop owner",
    "A new neighbour",
  ]),
);

export const cefrLevelOptions: FieldOption[] = [
  { value: "A1", label: "A1 — Beginner" },
  { value: "A2", label: "A2 — Elementary" },
  { value: "B1", label: "B1 — Intermediate" },
  { value: "B2", label: "B2 — Upper Intermediate" },
  { value: "C1", label: "C1 — Advanced" },
  { value: "C2", label: "C2 — Proficient" },
];

export function directionLabel(direction: string, pair?: Pair): string {
  const native = pair?.native ?? "your language";
  const target = pair?.target ?? "the target language";
  const labels: Record<Direction, string> = {
    translate_to_target: `Translate into ${target}`,
    translate_to_native: `Translate into ${native}`,
    explain_meaning: "Explain the meaning and nuance",
  };
  return labels[direction as Direction] ?? direction;
}
